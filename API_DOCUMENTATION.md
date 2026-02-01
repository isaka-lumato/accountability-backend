# AI Accountability Backend - API Documentation

**Base URL**: `http://localhost:3000`

---

## Table of Contents
1. [Health Check](#1-health-check)
2. [Ingest - Process Natural Language](#2-ingest---process-natural-language)
3. [Daily Plan - Generate](#3-daily-plan---generate)
4. [Daily Plan - Get Today's Plan](#4-daily-plan---get-todays-plan)
5. [Daily Reflection - Generate](#5-daily-reflection---generate)
6. [Daily Reflection - Get Today's Reflection](#6-daily-reflection---get-todays-reflection)
7. [Analytics - Get Metrics](#7-analytics---get-metrics)
8. [Response Types](#response-types)
9. [Postman Setup Guide](#postman-setup-guide)

---

## 1. Health Check

Check if the server is running.

| Property | Value |
|----------|-------|
| **URL** | `/health` |
| **Method** | `GET` |
| **Auth** | None |

### Response (200 OK)
```json
{
  "status": "ok",
  "timestamp": "2026-02-01T00:00:00.000Z",
  "version": "1.0.0"
}
```

---

## 2. Ingest - Process Natural Language

Send natural language text to be analyzed by AI. Extracts intent, mood, tasks, blockers, excuses, and wins.

| Property | Value |
|----------|-------|
| **URL** | `/ingest` |
| **Method** | `POST` |
| **Content-Type** | `application/json` |

### Request Body
```json
{
  "text": "I overslept this morning, skipped gym again. Wasted 2 hours on my phone. I really want to fix this pattern and get back on track today."
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `text` | string | Yes | Natural language input describing your day, tasks, feelings, etc. |

### Response (200 OK)
```json
{
  "id": "811b0fa2-ddc3-4164-90f3-aa43d11772e7",
  "intent": "reflection",
  "mood": "frustrated",
  "summary": "The user overslept, skipped the gym, and wasted time on their phone...",
  "tasks_extracted": [
    {
      "title": "go to gym",
      "priority": "high",
      "type": "skipped"
    },
    {
      "title": "avoid wasting time on phone",
      "priority": "high",
      "type": "todo"
    }
  ],
  "blockers": ["oversleeping", "phone usage"],
  "excuses_detected": ["overslept", "wasted 2 hours on my phone"],
  "wins_detected": [],
  "needs_response": true,
  "urgency": "medium"
}
```

### Response Fields
| Field | Type | Description |
|-------|------|-------------|
| `id` | string (UUID) | Unique ID of the entry |
| `intent` | string | One of: `check_in`, `reflection`, `planning`, `venting`, `update`, `question` |
| `mood` | string | Detected mood: `positive`, `neutral`, `frustrated`, `anxious`, `motivated`, `tired` |
| `summary` | string | AI-generated summary of the input |
| `tasks_extracted` | array | List of tasks with `title`, `priority`, `type` |
| `blockers` | array | Identified obstacles |
| `excuses_detected` | array | Patterns of excuse-making |
| `wins_detected` | array | Positive achievements |
| `needs_response` | boolean | Whether the user expects a response |
| `urgency` | string | `low`, `medium`, `high` |

---

## 3. Daily Plan - Generate

Generate a personalized daily plan based on memory and context.

| Property | Value |
|----------|-------|
| **URL** | `/plan/daily` |
| **Method** | `POST` |
| **Content-Type** | `application/json` |

### Request Body
```json
{
  "goals": ["exercise", "work on project"],
  "constraints": ["meeting at 2pm", "doctor appointment at 5pm"]
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `goals` | array | No | Specific goals for today |
| `constraints` | array | No | Time blocks or limitations |

### Response (200 OK)
```json
{
  "id": "plan-uuid-here",
  "date": "2026-02-01",
  "tasks": [
    {
      "title": "Morning gym session",
      "description": "30-minute cardio workout to start the day",
      "priority": "high",
      "timeEstimate": "30 minutes",
      "why": "Addresses the skipped gym pattern from yesterday"
    },
    {
      "title": "Deep work block",
      "description": "Focus on project without phone distractions",
      "priority": "high",
      "timeEstimate": "2 hours",
      "why": "Counteracts phone distraction habit"
    }
  ],
  "motivation": "Yesterday was a setback. Today is about simple, consistent action.",
  "tone": "balanced",
  "warnings": ["Watch out for phone distractions during transition times"],
  "adjustments": "Based on yesterday's patterns, focusing on 3 key tasks only"
}
```

---

## 4. Daily Plan - Get Today's Plan

Retrieve the already-generated plan for today.

| Property | Value |
|----------|-------|
| **URL** | `/plan/daily` |
| **Method** | `GET` |

### Response (200 OK)
```json
{
  "id": "plan-uuid-here",
  "date": "2026-02-01",
  "tasks": [...],
  "motivation": "...",
  "tone": "balanced",
  "warnings": [...],
  "adjustments": "..."
}
```

### Response (404 Not Found)
```json
{
  "error": "No plan found for today",
  "message": "Use POST /plan/daily to generate a plan"
}
```

---

## 5. Daily Reflection - Generate

Generate an end-of-day evaluation with scores and feedback.

| Property | Value |
|----------|-------|
| **URL** | `/reflect/daily` |
| **Method** | `POST` |
| **Content-Type** | `application/json` |

### Request Body
```json
{
  "summary": "I went to the gym, but only did 20 minutes. Got distracted by phone in the afternoon. Finished one task."
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `summary` | string | No | Optional end-of-day summary from user |

### Response (200 OK)
```json
{
  "id": "reflection-uuid",
  "date": "2026-02-01",
  "scores": {
    "honesty": 7,
    "alignment": 5,
    "effort": 6,
    "overall": 6
  },
  "feedback": {
    "headline": "Progress, Not Perfection",
    "message": "You showed up to the gym even though it was hard. That matters. The phone distraction is a pattern we need to break.",
    "tone": "encouraging"
  },
  "consequences": {
    "positive": ["Gym streak started", "Built some momentum"],
    "negative": ["Phone habit reinforced", "Only 1 of 3 tasks completed"]
  },
  "identity_updates": {
    "discipline": 0.5,
    "consistency": 0.3,
    "self_awareness": 0.7
  },
  "tomorrow_focus": "Lock phone in another room during work blocks"
}
```

---

## 6. Daily Reflection - Get Today's Reflection

Retrieve the already-generated reflection for today.

| Property | Value |
|----------|-------|
| **URL** | `/reflect/daily` |
| **Method** | `GET` |

### Response (200 OK)
Same structure as POST response.

### Response (404 Not Found)
```json
{
  "error": "No reflection found for today",
  "message": "Use POST /reflect/daily to generate a reflection"
}
```

---

## 7. Analytics - Get Metrics

Get structured analytics data (no AI calls, pure database aggregation).

| Property | Value |
|----------|-------|
| **URL** | `/analytics` |
| **Method** | `GET` |

### Query Parameters
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `days` | number | 7 | Number of days to include in analysis |

### Response (200 OK)
```json
{
  "daily": {
    "date": "2026-02-01",
    "tasks_completed": 2,
    "tasks_missed": 1,
    "completion_rate": 66.67,
    "entries_count": 3,
    "mood": "neutral"
  },
  "weekly": {
    "week_start": "2026-01-26",
    "week_end": "2026-02-01",
    "average_completion": 58.5,
    "consistency_score": 72,
    "mood_trend": "improving",
    "top_blockers": ["phone", "oversleeping"],
    "total_wins": 5
  },
  "overall": {
    "total_entries": 15,
    "total_tasks": 32,
    "lifetime_completion_rate": 62.5,
    "identity_scores": {
      "discipline": 6.2,
      "consistency": 5.8,
      "self_awareness": 7.1,
      "growth_mindset": 6.5
    },
    "streak": {
      "current": 3,
      "longest": 7
    }
  }
}
```

---

## Response Types

### Error Response
All endpoints return errors in this format:
```json
{
  "error": "Short error message",
  "message": "Detailed error description"
}
```

### Common HTTP Status Codes
| Code | Meaning |
|------|---------|
| 200 | Success |
| 400 | Bad Request (invalid input) |
| 404 | Not Found (resource doesn't exist) |
| 500 | Internal Server Error |

---

## Postman Setup Guide

### Step 1: Create a New Collection
1. Open Postman
2. Click **New** → **Collection**
3. Name it: `AI Accountability Backend`

### Step 2: Set Up Environment Variables
1. Click **Environments** → **Create Environment**
2. Name it: `Local Development`
3. Add variable:
   - **Name**: `base_url`
   - **Initial Value**: `http://localhost:3000`
   - **Current Value**: `http://localhost:3000`

### Step 3: Add Requests

#### Health Check
- **Method**: GET
- **URL**: `{{base_url}}/health`

#### Ingest Text
- **Method**: POST
- **URL**: `{{base_url}}/ingest`
- **Headers**: `Content-Type: application/json`
- **Body** (raw JSON):
```json
{
  "text": "I woke up late but managed to exercise. Feeling okay about today."
}
```

#### Generate Daily Plan
- **Method**: POST
- **URL**: `{{base_url}}/plan/daily`
- **Headers**: `Content-Type: application/json`
- **Body** (raw JSON):
```json
{
  "goals": ["finish project", "exercise"],
  "constraints": ["meeting at 3pm"]
}
```

#### Get Today's Plan
- **Method**: GET
- **URL**: `{{base_url}}/plan/daily`

#### Generate Reflection
- **Method**: POST
- **URL**: `{{base_url}}/reflect/daily`
- **Headers**: `Content-Type: application/json`
- **Body** (raw JSON):
```json
{
  "summary": "Completed 2 out of 3 tasks. Got distracted in the afternoon."
}
```

#### Get Today's Reflection
- **Method**: GET
- **URL**: `{{base_url}}/reflect/daily`

#### Get Analytics
- **Method**: GET
- **URL**: `{{base_url}}/analytics?days=7`

### Step 4: Test the Flow
1. Make sure server is running (`npm run dev`)
2. Send requests in this order:
   1. Health Check (verify server is up)
   2. Ingest (send some text)
   3. Generate Plan (create today's plan)
   4. Get Plan (verify it was saved)
   5. Generate Reflection (end-of-day)
   6. Analytics (see aggregated data)

---

## Frontend Integration Notes

### CORS
The backend currently allows all origins in development. For production, update `src/index.ts` to restrict origins.

### Typical User Flow
1. **Morning**: User opens app → `POST /ingest` with morning check-in → `POST /plan/daily` to get the day's plan
2. **During Day**: User sends updates → `POST /ingest` with progress notes
3. **Evening**: User completes day → `POST /reflect/daily` to get reflection
4. **Anytime**: User views progress → `GET /analytics`

### State Management Tips
- Store `daily_plan_id` in local state after `POST /plan/daily`
- Cache analytics data with a reasonable TTL (e.g., 5 minutes)
- The backend handles memory persistence; frontend doesn't need to track history

---

## Database Schema Reference

### Tables
| Table | Purpose |
|-------|---------|
| `DailyEntry` | Raw user inputs and AI extracted data |
| `DailyMemory` | Daily summaries, moods, scores |
| `WeeklyMemory` | Weekly patterns and trends |
| `IdentityMemory` | Long-term user traits (discipline, consistency, etc.) |
| `Task` | Individual task records |
| `DailyPlan` | Generated daily plans |

### Viewing Data
Run `npx prisma studio` to open a visual database browser at `http://localhost:5555`.

---

## Example Postman Collection (JSON)

Copy this into Postman via **Import** → **Raw Text**:

```json
{
  "info": {
    "name": "AI Accountability Backend",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "item": [
    {
      "name": "Health Check",
      "request": {
        "method": "GET",
        "url": "http://localhost:3000/health"
      }
    },
    {
      "name": "Ingest Text",
      "request": {
        "method": "POST",
        "url": "http://localhost:3000/ingest",
        "header": [{"key": "Content-Type", "value": "application/json"}],
        "body": {
          "mode": "raw",
          "raw": "{\"text\": \"I woke up late but managed to exercise. Feeling okay about today.\"}"
        }
      }
    },
    {
      "name": "Generate Daily Plan",
      "request": {
        "method": "POST",
        "url": "http://localhost:3000/plan/daily",
        "header": [{"key": "Content-Type", "value": "application/json"}],
        "body": {
          "mode": "raw",
          "raw": "{\"goals\": [\"finish project\", \"exercise\"], \"constraints\": [\"meeting at 3pm\"]}"
        }
      }
    },
    {
      "name": "Get Today's Plan",
      "request": {
        "method": "GET",
        "url": "http://localhost:3000/plan/daily"
      }
    },
    {
      "name": "Generate Reflection",
      "request": {
        "method": "POST",
        "url": "http://localhost:3000/reflect/daily",
        "header": [{"key": "Content-Type", "value": "application/json"}],
        "body": {
          "mode": "raw",
          "raw": "{\"summary\": \"Completed 2 out of 3 tasks. Got distracted in the afternoon.\"}"
        }
      }
    },
    {
      "name": "Get Today's Reflection",
      "request": {
        "method": "GET",
        "url": "http://localhost:3000/reflect/daily"
      }
    },
    {
      "name": "Get Analytics",
      "request": {
        "method": "GET",
        "url": "http://localhost:3000/analytics?days=7"
      }
    }
  ]
}
```

---

**Happy Building!** 🚀
