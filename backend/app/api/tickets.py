from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import Optional
from datetime import datetime

from app.database import get_db
from app.models.ticket import Ticket, TicketStatus
from app.schemas.ticket import (
    TicketCreate,
    TicketResponse,
    TicketDetail,
    TicketResolve,
    TicketList
)
from app.worker import process_ticket_task

router = APIRouter(prefix="/tickets", tags=["tickets"])


@router.post("/", response_model=TicketResponse, status_code=status.HTTP_201_CREATED)
def create_ticket(ticket_data: TicketCreate, db: Session = Depends(get_db)):
    """
    Create a new support ticket.
    
    CRITICAL: This endpoint returns immediately (201 Created) without waiting
    for AI processing. The AI triage happens asynchronously in the background.
    """
    # Create ticket in database with PENDING status
    ticket = Ticket(
        customer_name=ticket_data.customer_name,
        customer_email=ticket_data.customer_email,
        subject=ticket_data.subject,
        complaint=ticket_data.complaint,
        status=TicketStatus.PENDING
    )
    
    db.add(ticket)
    db.commit()
    db.refresh(ticket)
    
    # Queue the ticket for async AI processing
    # This happens in the background - we don't wait for it
    process_ticket_task.delay(ticket.id)
    
    return TicketResponse(
        id=ticket.id,
        status=ticket.status,
        message="Ticket created successfully. AI processing in progress."
    )


@router.get("/", response_model=TicketList)
def list_tickets(
    page: int = 1,
    page_size: int = 20,
    status: Optional[TicketStatus] = None,
    urgency: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """
    List all tickets with optional filtering.
    Supports pagination and filtering by status/urgency.
    """
    query = db.query(Ticket)
    
    # Apply filters
    if status:
        query = query.filter(Ticket.status == status)
    if urgency:
        query = query.filter(Ticket.urgency == urgency)
    
    # Get total count
    total = query.count()
    
    # Apply pagination and ordering (newest first)
    tickets = query.order_by(Ticket.created_at.desc()) \
        .offset((page - 1) * page_size) \
        .limit(page_size) \
        .all()
    
    return TicketList(
        tickets=[TicketDetail.model_validate(t) for t in tickets],
        total=total,
        page=page,
        page_size=page_size
    )


@router.get("/{ticket_id}", response_model=TicketDetail)
def get_ticket(ticket_id: int, db: Session = Depends(get_db)):
    """Get a specific ticket by ID."""
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    
    if not ticket:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Ticket {ticket_id} not found"
        )
    
    return TicketDetail.model_validate(ticket)


@router.patch("/{ticket_id}/resolve", response_model=TicketDetail)
def resolve_ticket(
    ticket_id: int,
    resolve_data: TicketResolve,
    db: Session = Depends(get_db)
):
    """
    Resolve a ticket with agent's final response.
    The agent can edit the AI draft before resolving.
    """
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    
    if not ticket:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Ticket {ticket_id} not found"
        )
    
    if ticket.status == TicketStatus.RESOLVED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ticket is already resolved"
        )
    
    if ticket.status == TicketStatus.PENDING or ticket.status == TicketStatus.PROCESSING:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot resolve ticket before AI processing completes"
        )
    
    # Update ticket
    ticket.final_response = resolve_data.final_response
    ticket.resolved_by = resolve_data.resolved_by
    ticket.status = TicketStatus.RESOLVED
    ticket.resolved_at = datetime.utcnow()
    
    db.commit()
    db.refresh(ticket)
    
    return TicketDetail.model_validate(ticket)


@router.get("/stats/summary")
def get_stats(db: Session = Depends(get_db)):
    """Get ticket statistics for dashboard."""
    total = db.query(Ticket).count()
    pending = db.query(Ticket).filter(Ticket.status == TicketStatus.PENDING).count()
    processing = db.query(Ticket).filter(Ticket.status == TicketStatus.PROCESSING).count()
    processed = db.query(Ticket).filter(Ticket.status == TicketStatus.PROCESSED).count()
    resolved = db.query(Ticket).filter(Ticket.status == TicketStatus.RESOLVED).count()
    
    # Urgency breakdown (only for processed/resolved tickets)
    from app.models.ticket import TicketUrgency
    high_urgency = db.query(Ticket).filter(Ticket.urgency == TicketUrgency.HIGH).count()
    medium_urgency = db.query(Ticket).filter(Ticket.urgency == TicketUrgency.MEDIUM).count()
    low_urgency = db.query(Ticket).filter(Ticket.urgency == TicketUrgency.LOW).count()
    
    return {
        "total": total,
        "by_status": {
            "pending": pending,
            "processing": processing,
            "processed": processed,
            "resolved": resolved
        },
        "by_urgency": {
            "high": high_urgency,
            "medium": medium_urgency,
            "low": low_urgency
        }
    }
