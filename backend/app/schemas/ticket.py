from pydantic import BaseModel, EmailStr, Field
from datetime import datetime
from typing import Optional, List
from app.models.ticket import TicketStatus, TicketCategory, TicketUrgency


class TicketCreate(BaseModel):
    """Schema for creating a new ticket."""
    customer_name: str = Field(..., min_length=1, max_length=255)
    customer_email: EmailStr
    subject: str = Field(..., min_length=1, max_length=500)
    complaint: str = Field(..., min_length=10)


class TicketResponse(BaseModel):
    """Schema for ticket creation response."""
    id: int
    status: TicketStatus
    message: str
    
    class Config:
        from_attributes = True


class TicketDetail(BaseModel):
    """Schema for full ticket details."""
    id: int
    customer_name: str
    customer_email: str
    subject: str
    complaint: str
    status: TicketStatus
    category: Optional[TicketCategory] = None
    urgency: Optional[TicketUrgency] = None
    sentiment_score: Optional[int] = None
    ai_draft_response: Optional[str] = None
    final_response: Optional[str] = None
    resolved_by: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    processed_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True


class TicketList(BaseModel):
    """Schema for ticket list response."""
    tickets: List[TicketDetail]
    total: int
    page: int
    page_size: int


class TicketResolve(BaseModel):
    """Schema for resolving a ticket."""
    final_response: str = Field(..., min_length=10)
    resolved_by: str = Field(..., min_length=1, max_length=255)


class AITriageResult(BaseModel):
    """Schema for AI triage result - ensures valid JSON from AI."""
    category: TicketCategory
    urgency: TicketUrgency
    sentiment_score: int = Field(..., ge=1, le=10)
    draft_response: str
    
    class Config:
        from_attributes = True
