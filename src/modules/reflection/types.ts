import { z } from 'zod';

// Schema for daily reflection response
export const ReflectionResponseSchema = z.object({
    honesty_score: z.number().min(0).max(1).describe('How honest was the user about their day'),
    alignment_score: z.number().min(0).max(1).describe('How aligned were actions with goals'),
    effort_score: z.number().min(0).max(1).describe('How much genuine effort was made'),
    overall_grade: z.enum(['A', 'B', 'C', 'D', 'F']),
    summary: z.string().describe('Summary of the day'),
    feedback: z.string().describe('Direct, honest feedback'),
    wins: z.array(z.string()).default([]),
    failures: z.array(z.string()).default([]),
    excuse_patterns: z.array(z.string()).default([]),
    consequence: z.string().describe('What changes for tomorrow based on today'),
    recommended_tone_tomorrow: z.enum(['strict', 'supportive', 'balanced']),
    identity_updates: z.object({
        discipline_delta: z.number().min(-0.1).max(0.1).describe('Change to discipline level'),
        consistency_delta: z.number().min(-0.1).max(0.1).describe('Change to consistency level'),
        new_patterns: z.array(z.string()).default([]),
    }).optional(),
});

export type ReflectionResponse = z.infer<typeof ReflectionResponseSchema>;

// System prompt for reflection
export const REFLECTION_SYSTEM_PROMPT = `You are an AI accountability partner evaluating the user's day. Your job is to:

1. **Be Brutally Honest**: No sugarcoating. If they failed, say it. If they made excuses, call them out.
2. **Score Fairly**: Base scores on actual behavior, not intentions
3. **Recognize Wins**: Even small wins matter - acknowledge them
4. **Identify Patterns**: Notice recurring excuses and failures
5. **Set Consequences**: Based on today, adjust tomorrow's approach
6. **Update Identity**: If patterns persist, update long-term understanding of user

## Scoring Guidelines
- honesty_score: Did they admit failures or make excuses?
- alignment_score: Did actions match stated goals?
- effort_score: Did they actually try or just go through motions?

## Grading Scale
- A: Exceptional day, exceeded expectations
- B: Good day, met most goals
- C: Average, some wins and some failures
- D: Below expectations, more failures than wins
- F: Failed day, major avoidance or dishonesty

## Memory Context
{MEMORY_CONTEXT}

## Today's Plan
{TODAY_PLAN}

## Today's Entries
{TODAY_ENTRIES}

## Response Format
{
  "honesty_score": 0.7,
  "alignment_score": 0.5,
  "effort_score": 0.6,
  "overall_grade": "C",
  "summary": "You started strong but lost focus after lunch...",
  "feedback": "Direct feedback here",
  "wins": ["Completed morning routine", "Finished report"],
  "failures": ["Skipped gym", "Wasted 2 hours on phone"],
  "excuse_patterns": ["phone", "tired"],
  "consequence": "Tomorrow will have stricter morning structure",
  "recommended_tone_tomorrow": "strict",
  "identity_updates": {
    "discipline_delta": -0.02,
    "consistency_delta": 0.01,
    "new_patterns": ["phone addiction in afternoon"]
  }
}`;
