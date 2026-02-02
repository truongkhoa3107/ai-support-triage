"""
Celery worker for background AI processing.

CRITICAL: This is the key to the "non-blocking API" requirement.
The POST /tickets endpoint queues work here and returns immediately.
"""

import logging
from datetime import datetime
from celery import Celery
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import SessionLocal
from app.models.ticket import Ticket, TicketStatus
from app.services.ai_triage import AITriageService

logger = logging.getLogger(__name__)

settings = get_settings()

# Create Celery app
celery_app = Celery(
    "worker",
    broker=settings.redis_url,
    backend=settings.redis_url
)

# Celery configuration
celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    task_time_limit=60,  # 60 second timeout for AI processing
    worker_prefetch_multiplier=1,  # Process one task at a time
)


def get_db_session() -> Session:
    """Get a database session for the worker."""
    return SessionLocal()


@celery_app.task(bind=True, max_retries=3, default_retry_delay=5)
def process_ticket_task(self, ticket_id: int):
    """
    Background task to process a ticket with AI triage.
    
    This task:
    1. Updates ticket status to PROCESSING
    2. Calls the AI triage service
    3. Stores the structured AI response in the database
    4. Updates ticket status to PROCESSED
    
    If AI fails, the ticket still moves to PROCESSED with fallback values.
    """
    logger.info(f"Starting AI processing for ticket {ticket_id}")
    
    db = get_db_session()
    
    try:
        # Get the ticket
        ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
        
        if not ticket:
            logger.error(f"Ticket {ticket_id} not found")
            return {"status": "error", "message": "Ticket not found"}
        
        if ticket.status != TicketStatus.PENDING:
            logger.warning(f"Ticket {ticket_id} is not in PENDING status")
            return {"status": "skipped", "message": "Ticket already processed"}
        
        # Update status to PROCESSING
        ticket.status = TicketStatus.PROCESSING
        db.commit()
        
        # Call AI triage service
        ai_service = AITriageService()
        result = ai_service.triage_ticket(
            subject=ticket.subject,
            complaint=ticket.complaint,
            customer_name=ticket.customer_name
        )
        
        # Update ticket with AI results
        # These are stored as distinct database fields, not just text
        ticket.category = result.category
        ticket.urgency = result.urgency
        ticket.sentiment_score = result.sentiment_score
        ticket.ai_draft_response = result.draft_response
        ticket.status = TicketStatus.PROCESSED
        ticket.processed_at = datetime.utcnow()
        
        db.commit()
        
        logger.info(f"Successfully processed ticket {ticket_id}: {result.category}, {result.urgency}")
        
        return {
            "status": "success",
            "ticket_id": ticket_id,
            "category": result.category.value,
            "urgency": result.urgency.value,
            "sentiment_score": result.sentiment_score
        }
        
    except Exception as e:
        logger.error(f"Error processing ticket {ticket_id}: {e}")
        db.rollback()
        
        # Retry the task if we haven't exceeded max retries
        try:
            self.retry(exc=e)
        except self.MaxRetriesExceededError:
            # Mark ticket as processed with fallback values
            ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
            if ticket:
                from app.models.ticket import TicketCategory, TicketUrgency
                ticket.category = TicketCategory.UNKNOWN
                ticket.urgency = TicketUrgency.MEDIUM
                ticket.sentiment_score = 5
                ticket.ai_draft_response = "Thank you for contacting us. A support agent will review your ticket and respond shortly."
                ticket.status = TicketStatus.PROCESSED
                ticket.processed_at = datetime.utcnow()
                db.commit()
            
            return {"status": "failed", "message": str(e)}
        
    finally:
        db.close()
