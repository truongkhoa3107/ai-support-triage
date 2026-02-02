# AI Support Triage Hub

An AI-powered support ticket triage system that automatically categorizes, prioritizes, and drafts responses for customer complaints using asynchronous background processing.

![Architecture](https://img.shields.io/badge/Architecture-Async%20Processing-blue)
![Frontend](https://img.shields.io/badge/Frontend-Next.js%2014-black)
![Backend](https://img.shields.io/badge/Backend-FastAPI-green)
![Database](https://img.shields.io/badge/Database-PostgreSQL-blue)
![AI](https://img.shields.io/badge/AI-OpenAI%20GPT--4o--mini-purple)

## 🎯 Key Features

- **Non-blocking API**: Ticket submission returns immediately (201 Created) while AI processing happens in the background
- **AI Triage**: Automatic categorization (Billing/Technical/Feature Request), urgency scoring (High/Medium/Low), sentiment analysis (1-10), and draft response generation
- **Real-time Dashboard**: Color-coded tickets by urgency with auto-refresh
- **Agent Workflow**: Edit AI drafts and resolve tickets

## 🏗️ Architecture

```
┌─────────────┐     POST /tickets     ┌─────────────┐
│   Next.js   │ ────────────────────▶ │   FastAPI   │ ──▶ Returns 201 immediately
│  Dashboard  │                       │   Backend   │
└─────────────┘                       └──────┬──────┘
       ▲                                     │
       │ Poll (5s)                           │ Enqueue task
       │                                     ▼
       │                              ┌─────────────┐
       │                              │    Redis    │
       │                              │   (Queue)   │
       │                              └──────┬──────┘
       │                                     │
       │                                     ▼
┌──────┴──────┐                       ┌─────────────┐
│  PostgreSQL │ ◀──────────────────── │   Celery    │ ──▶ OpenAI API
│  (Tickets)  │     Update ticket     │   Worker    │     (3-5 seconds)
└─────────────┘                       └─────────────┘
```

## 🚀 Quick Start

### Prerequisites

- Docker & Docker Compose
- OpenAI API Key

### 1. Clone and Setup

```bash
cd ai-support-triage

# Create environment file
cp backend/.env.example backend/.env

# Edit backend/.env and add your OpenAI API key
# OPENAI_API_KEY=sk-your-api-key-here
```

### 2. Start with Docker Compose

```bash
# Start all services (PostgreSQL, Redis, Backend, Worker, Frontend)
docker-compose up --build
```

### 3. Access the Application

- **Frontend Dashboard**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **API Documentation**: http://localhost:8000/docs

## 🔧 Development Setup (Without Docker)

### Backend

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Create .env file
cp .env.example .env
# Add your OPENAI_API_KEY

# Start PostgreSQL and Redis (via Docker or locally)
docker-compose up -d postgres redis

# Run database migrations (auto-created on startup)
# Start the API server
uvicorn app.main:app --reload --port 8000

# In a separate terminal, start the Celery worker
celery -A app.worker.celery_app worker --loglevel=info
```

### Frontend

```bash
cd frontend

# Install dependencies
npm install

# Create environment file
cp .env.local.example .env.local

# Start development server
npm run dev
```

## 📚 API Endpoints

| Method | Endpoint                     | Description                                   |
| ------ | ---------------------------- | --------------------------------------------- |
| POST   | `/api/tickets/`              | Create a new ticket (returns 201 immediately) |
| GET    | `/api/tickets/`              | List all tickets with pagination              |
| GET    | `/api/tickets/{id}`          | Get ticket details                            |
| PATCH  | `/api/tickets/{id}/resolve`  | Resolve a ticket                              |
| GET    | `/api/tickets/stats/summary` | Get dashboard statistics                      |

### Example: Create Ticket

```bash
curl -X POST http://localhost:8000/api/tickets/ \
  -H "Content-Type: application/json" \
  -d '{
    "customer_name": "John Doe",
    "customer_email": "john@example.com",
    "subject": "Billing issue",
    "complaint": "I was charged twice for my subscription this month. Please refund!"
  }'
```

Response (immediate, < 100ms):

```json
{
  "id": 1,
  "status": "pending",
  "message": "Ticket created successfully. AI processing in progress."
}
```

After 3-5 seconds, the ticket status changes to `processed` with:

- `category`: "Billing"
- `urgency`: "High"
- `sentiment_score`: 3
- `ai_draft_response`: "Dear John, I sincerely apologize for the double charge..."

## 🧠 Engineering Decisions

### 1. Non-Blocking API (Key Constraint)

The `POST /tickets` endpoint uses Celery to queue AI processing:

```python
# app/api/tickets.py
@router.post("/", status_code=status.HTTP_201_CREATED)
def create_ticket(ticket_data: TicketCreate, db: Session = Depends(get_db)):
    # Create ticket in database
    ticket = Ticket(...)
    db.add(ticket)
    db.commit()

    # Queue for async processing - returns immediately
    process_ticket_task.delay(ticket.id)

    return {"id": ticket.id, "status": "pending", ...}
```

### 2. Structured AI Output (Key Constraint)

The AI service enforces valid JSON responses stored as distinct database fields:

```python
# app/services/ai_triage.py
response = self.client.chat.completions.create(
    model="gpt-4o-mini",
    messages=[...],
    response_format={"type": "json_object"}  # Force JSON
)

# Validate with Pydantic
result = AITriageResult(
    category=self._normalize_category(data.get("category")),
    urgency=self._normalize_urgency(data.get("urgency")),
    sentiment_score=self._normalize_sentiment(data.get("sentiment_score")),
    draft_response=data.get("draft_response")
)
```

### 3. Fallback Handling

If AI fails, the system gracefully degrades:

```python
def _get_fallback_result(self) -> AITriageResult:
    return AITriageResult(
        category=TicketCategory.UNKNOWN,
        urgency=TicketUrgency.MEDIUM,
        sentiment_score=5,
        draft_response="Thank you for contacting us..."
    )
```

## 📁 Project Structure

```
ai-support-triage/
├── docker-compose.yml
├── README.md
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── .env.example
│   └── app/
│       ├── main.py           # FastAPI app
│       ├── config.py         # Settings
│       ├── database.py       # SQLAlchemy setup
│       ├── worker.py         # Celery tasks
│       ├── models/
│       │   └── ticket.py     # SQLAlchemy models
│       ├── schemas/
│       │   └── ticket.py     # Pydantic schemas
│       ├── api/
│       │   └── tickets.py    # API routes
│       └── services/
│           └── ai_triage.py  # OpenAI integration
└── frontend/
    ├── Dockerfile
    ├── package.json
    └── src/
        ├── app/
        │   ├── page.tsx          # Dashboard
        │   ├── submit/page.tsx   # Submit form
        │   └── ticket/[id]/page.tsx  # Detail view
        ├── components/
        │   ├── TicketCard.tsx
        │   └── StatsCard.tsx
        ├── lib/
        │   └── api.ts        # API client
        └── types/
            └── ticket.ts     # TypeScript types
```

## 🧪 Testing the Workflow

1. **Submit a Ticket**: Go to http://localhost:3000/submit
2. **Use Quick Test Examples**: Click a sample complaint to auto-fill
3. **Observe Async Processing**:
   - Ticket appears immediately with "Pending" status
   - After 3-5 seconds, status changes to "Ready for Review"
   - AI fields (category, urgency, sentiment, draft) are populated
4. **Review & Resolve**: Click ticket, edit draft if needed, resolve

## 🎥 Video Demo Points

When recording your Loom video, demonstrate:

1. **Non-blocking API**: Show the 201 response timing vs. AI processing time
2. **Dashboard Updates**: Show auto-refresh catching the status change
3. **Color Coding**: Point out the urgency-based borders (red/amber/green)
4. **AI Structured Output**: Show the database fields are populated correctly
5. **Edge Case Handling**: What happens if AI fails (fallback response)

## 📝 License

MIT License - Built for technical assessment demonstration
