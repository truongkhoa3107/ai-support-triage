from sqlalchemy import Column, Integer, String, Text, DateTime, Enum as SQLEnum
from sqlalchemy.sql import func
from app.database import Base
import enum


class TicketStatus(str, enum.Enum):
    """Ticket processing status."""
    PENDING = "pending"        # Just created, waiting for AI processing
    PROCESSING = "processing"  # AI is currently processing
    PROCESSED = "processed"    # AI has processed, ready for agent review
    RESOLVED = "resolved"      # Agent has resolved the ticket


class TicketCategory(str, enum.Enum):
    """Ticket category assigned by AI."""
    BILLING = "Billing"
    TECHNICAL = "Technical"
    FEATURE_REQUEST = "Feature Request"
    UNKNOWN = "Unknown"


class TicketUrgency(str, enum.Enum):
    """Ticket urgency level assigned by AI."""
    HIGH = "High"
    MEDIUM = "Medium"
    LOW = "Low"


class Ticket(Base):
    """Support ticket model."""
    
    __tablename__ = "tickets"
    
    id = Column(Integer, primary_key=True, index=True)
    
    # Customer information
    customer_name = Column(String(255), nullable=False)
    customer_email = Column(String(255), nullable=False)
    subject = Column(String(500), nullable=False)
    complaint = Column(Text, nullable=False)
    
    # Processing status
    status = Column(
        SQLEnum(TicketStatus),
        default=TicketStatus.PENDING,
        nullable=False
    )
    
    # AI-generated fields (populated after processing)
    category = Column(SQLEnum(TicketCategory), nullable=True)
    urgency = Column(SQLEnum(TicketUrgency), nullable=True)
    sentiment_score = Column(Integer, nullable=True)  # 1-10 scale
    ai_draft_response = Column(Text, nullable=True)
    
    # Agent response (can be edited from AI draft)
    final_response = Column(Text, nullable=True)
    resolved_by = Column(String(255), nullable=True)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    processed_at = Column(DateTime(timezone=True), nullable=True)
    resolved_at = Column(DateTime(timezone=True), nullable=True)
    
    def __repr__(self):
        return f"<Ticket {self.id}: {self.subject[:30]}...>"
