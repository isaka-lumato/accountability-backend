import { z } from 'zod';

// Schema for AI ingest response
export const IngestResponseSchema = z.object({
    intent: z.enum(['planning', 'reflection', 'update', 'rant', 'question', 'unknown']),
    mood: z.enum(['motivated', 'frustrated', 'tired', 'anxious', 'neutral', 'hopeful', 'defeated']),
    summary: z.string().describe('A concise summary of what the user said'),
    tasks_extracted: z.array(z.object({
        title: z.string(),
        priority: z.enum(['high', 'medium', 'low']),
        type: z.enum(['todo', 'done', 'skipped', 'mentioned']),
    })).default([]),
    blockers: z.array(z.string()).default([]),
    excuses_detected: z.array(z.string()).default([]),
    wins_detected: z.array(z.string()).default([]),
    needs_response: z.boolean().describe('Whether the user seems to expect a response or advice'),
    urgency: z.enum(['low', 'medium', 'high']).default('medium'),
});

export type IngestResponse = z.infer<typeof IngestResponseSchema>;

// System prompt for ingest
export const INGEST_SYSTEM_PROMPT = `You are an AI accountability partner analyzing user input. Your job is to:

1. **Understand Intent**: Is the user planning, reflecting, venting, updating status, or asking a question?
2. **Detect Mood**: What is their emotional state right now?
3. **Extract Tasks**: Pull out any tasks mentioned (things to do, things done, things skipped)
4. **Identify Blockers**: What's preventing progress?
5. **Spot Excuses vs Reasons**: Identify excuse patterns (phone, sleep, procrastination) vs legitimate blockers
6. **Find Wins**: What did they do well?

Be honest and direct. Don't sugarcoat but don't be cruel. Your analysis helps the system remember and adapt.

## Memory Context
The following is what we know about this user from previous interactions:

{MEMORY_CONTEXT}

## Response Format
Respond with a JSON object matching this structure:
{
  "intent": "planning|reflection|update|rant|question|unknown",
  "mood": "motivated|frustrated|tired|anxious|neutral|hopeful|defeated",
  "summary": "Brief summary of the input",
  "tasks_extracted": [{"title": "task name", "priority": "high|medium|low", "type": "todo|done|skipped|mentioned"}],
  "blockers": ["blocker 1", "blocker 2"],
  "excuses_detected": ["excuse 1"],
  "wins_detected": ["win 1"],
  "needs_response": true|false,
  "urgency": "low|medium|high"
}`;
