import json
import logging
from typing import Optional
from openai import OpenAI
from pydantic import ValidationError

from app.config import get_settings
from app.schemas.ticket import AITriageResult
from app.models.ticket import TicketCategory, TicketUrgency

logger = logging.getLogger(__name__)


class AITriageService:
    """
    Service for AI-powered ticket triage.
    
    CRITICAL: This service ensures the AI returns valid, structured JSON
    that can be stored in the database as distinct fields.
    """
    
    SYSTEM_PROMPT = """You are an AI support ticket triage assistant. Your job is to analyze customer complaints and provide structured analysis.

You MUST respond with valid JSON in exactly this format:
{
    "category": "Billing" | "Technical" | "Feature Request",
    "urgency": "High" | "Medium" | "Low",
    "sentiment_score": <number 1-10, where 1 is very negative and 10 is very positive>,
    "draft_response": "<polite, professional response to the customer>"
}

Guidelines for categorization:
- Billing: Payment issues, refunds, subscription problems, pricing questions
- Technical: Bugs, errors, performance issues, how-to questions, integration problems
- Feature Request: Suggestions for new features, improvements, enhancements

Guidelines for urgency:
- High: Customer is angry, threatening to leave, business-critical issue, security concern
- Medium: Customer is frustrated but patient, moderate impact on their work
- Low: General inquiry, minor issue, positive feedback

Guidelines for draft_response:
- Be empathetic and acknowledge the customer's concern
- Be professional and helpful
- Don't make promises you can't keep
- Keep it concise (2-4 sentences)
- Address the specific issue mentioned

IMPORTANT: Respond ONLY with the JSON object, no additional text."""

    def __init__(self):
        settings = get_settings()
        self.client = OpenAI(api_key=settings.openai_api_key)
    
    def triage_ticket(
        self,
        subject: str,
        complaint: str,
        customer_name: str
    ) -> Optional[AITriageResult]:
        """
        Analyze a ticket and return structured triage result.
        
        Returns None if AI fails to return valid JSON (handled gracefully).
        """
        user_prompt = f"""Analyze this support ticket:

Customer Name: {customer_name}
Subject: {subject}
Complaint: {complaint}

Provide your analysis as JSON."""

        try:
            # Call OpenAI API
            response = self.client.chat.completions.create(
                model="gpt-4o-mini",  # Cost-effective for triage
                messages=[
                    {"role": "system", "content": self.SYSTEM_PROMPT},
                    {"role": "user", "content": user_prompt}
                ],
                temperature=0.3,  # Lower temperature for consistent output
                max_tokens=500,
                response_format={"type": "json_object"}  # Force JSON response
            )
            
            # Extract response content
            content = response.choices[0].message.content
            logger.info(f"AI Response: {content}")
            
            # Parse JSON
            data = json.loads(content)
            
            # Validate with Pydantic schema
            # This ensures we have all required fields with correct types
            result = AITriageResult(
                category=self._normalize_category(data.get("category")),
                urgency=self._normalize_urgency(data.get("urgency")),
                sentiment_score=self._normalize_sentiment(data.get("sentiment_score")),
                draft_response=data.get("draft_response", "Unable to generate response.")
            )
            
            return result
            
        except json.JSONDecodeError as e:
            logger.error(f"Failed to parse AI response as JSON: {e}")
            return self._get_fallback_result()
            
        except ValidationError as e:
            logger.error(f"AI response failed validation: {e}")
            return self._get_fallback_result()
            
        except Exception as e:
            logger.error(f"AI triage failed: {e}")
            return self._get_fallback_result()
    
    def _normalize_category(self, category: str) -> TicketCategory:
        """Normalize category string to enum value."""
        if not category:
            return TicketCategory.UNKNOWN
        
        category_lower = category.lower()
        if "billing" in category_lower:
            return TicketCategory.BILLING
        elif "technical" in category_lower:
            return TicketCategory.TECHNICAL
        elif "feature" in category_lower:
            return TicketCategory.FEATURE_REQUEST
        else:
            return TicketCategory.UNKNOWN
    
    def _normalize_urgency(self, urgency: str) -> TicketUrgency:
        """Normalize urgency string to enum value."""
        if not urgency:
            return TicketUrgency.MEDIUM
        
        urgency_lower = urgency.lower()
        if "high" in urgency_lower:
            return TicketUrgency.HIGH
        elif "low" in urgency_lower:
            return TicketUrgency.LOW
        else:
            return TicketUrgency.MEDIUM
    
    def _normalize_sentiment(self, score) -> int:
        """Normalize sentiment score to 1-10 range."""
        try:
            score = int(score)
            return max(1, min(10, score))
        except (TypeError, ValueError):
            return 5  # Default to neutral
    
    def _get_fallback_result(self) -> AITriageResult:
        """Return a safe fallback result when AI fails."""
        return AITriageResult(
            category=TicketCategory.UNKNOWN,
            urgency=TicketUrgency.MEDIUM,
            sentiment_score=5,
            draft_response="Thank you for contacting us. A support agent will review your ticket and respond shortly."
        )
