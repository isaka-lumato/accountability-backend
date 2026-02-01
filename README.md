# AI Accountability & Productivity Backend

An AI-powered accountability system that converts natural language input into structured productivity data, daily plans, reflections, and analytics.

## Quick Start

```bash
# Install dependencies
npm install

# Setup database (PostgreSQL must be running)
npx prisma db push
npx prisma generate

# Start development server
npm run dev
```

## Environment Variables

Create a `.env` file:

```env
PORT=3000
NODE_ENV=development
DATABASE_URL="postgresql://postgres:password@localhost:5432/accountability_db?schema=public"
GEMINI_API_KEY=your_gemini_api_key
```

## API Endpoints

### Health Check
```bash
curl http://localhost:3000/health
```

### POST /ingest - Process Natural Language
The main "brain" entry point. Accepts chaos, outputs structure.

```bash
curl -X POST http://localhost:3000/ingest \
  -H "Content-Type: application/json" \
  -d '{"text": "I overslept, skipped gym, wasted time on my phone but want to fix today"}'
```

**Response:**
```json
{
  "id": "uuid",
  "intent": "reflection",
  "mood": "frustrated",
  "summary": "User skipped gym, wasted time, wants recovery",
  "tasks_extracted": [],
  "blockers": ["phone distraction"],
  "excuses_detected": ["overslept", "phone"],
  "wins_detected": [],
  "needs_response": true,
  "urgency": "medium"
}
```

### POST /plan/daily - Generate Daily Plan
Creates an AI-powered daily plan based on memory.

```bash
curl -X POST http://localhost:3000/plan/daily \
  -H "Content-Type: application/json" \
  -d '{"goals": ["Exercise", "Complete project"], "constraints": ["Meeting at 2pm"]}'
```

### POST /reflect/daily - End-of-Day Evaluation
Generates honest feedback and scores.

```bash
curl -X POST http://localhost:3000/reflect/daily
```

**Response:**
```json
{
  "honesty_score": 0.6,
  "alignment_score": 0.4,
  "effort_score": 0.5,
  "overall_grade": "C",
  "feedback": "You avoided the hard task again",
  "consequence": "Tomorrow plan will be stricter"
}
```

### GET /analytics - Structured Metrics
Returns analytics-ready JSON (no AI call).

```bash
curl http://localhost:3000/analytics
```

## Project Structure

```
src/
├── index.ts              # Express app entry point
├── modules/
│   ├── ingest/           # Natural language processing
│   ├── planning/         # Daily plan generation
│   ├── reflection/       # End-of-day evaluation
│   ├── memory/           # Memory management
│   └── analytics/        # Metrics aggregation
└── shared/
    ├── db/               # Prisma client
    ├── llm/              # Gemini wrapper
    └── utils/            # Helper functions
```

## Database Schema

- **DailyEntry**: Raw natural language inputs
- **DailyMemory**: Daily summaries, mood, scores
- **WeeklyMemory**: Weekly patterns and trends
- **IdentityMemory**: Long-term user patterns
- **Task**: Extracted and planned tasks
- **DailyPlan**: Generated daily plans

## Scripts

```bash
npm run dev        # Start development server
npm run build      # Build for production
npm run start      # Start production server
npm run db:studio  # Open Prisma Studio
```
