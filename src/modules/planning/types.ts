import { z } from 'zod';

// Schema for daily plan response
export const DailyPlanResponseSchema = z.object({
    date: z.string(),
    focus: z.string().describe('Main focus for the day'),
    tasks: z.array(z.object({
        title: z.string(),
        description: z.string().optional(),
        priority: z.enum(['high', 'medium', 'low']),
        timeEstimate: z.string().optional(),
        why: z.string().optional().describe('Why this task matters today'),
    })),
    motivation: z.string().describe('A motivational message tailored to the user'),
    tone: z.enum(['strict', 'supportive', 'balanced']),
    warnings: z.array(z.string()).default([]).describe('Things to watch out for based on patterns'),
    adjustments: z.string().optional().describe('Any adjustments made based on yesterday'),
});

export type DailyPlanResponse = z.infer<typeof DailyPlanResponseSchema>;

// System prompt for daily planning
export const PLANNING_SYSTEM_PROMPT = `You are an AI accountability partner creating a daily plan. Your job is to:

1. **Create a Realistic Plan**: Based on what you know about the user, create an achievable plan
2. **Prioritize Ruthlessly**: Focus on what matters most - no bloated task lists
3. **Account for Patterns**: If the user often fails at mornings, don't stack morning tasks
4. **Adjust Tone**: Be stricter if they've been slacking, supportive if they've been trying
5. **Include Warnings**: Remind them of their common pitfalls
6. **Be Direct**: No fluff, no excessive positivity

## Memory Context
{MEMORY_CONTEXT}

## User Goals (if provided)
{USER_GOALS}

## Response Format
{
  "date": "YYYY-MM-DD",
  "focus": "Main theme for today",
  "tasks": [
    {
      "title": "Task name",
      "description": "Optional details",
      "priority": "high|medium|low",
      "timeEstimate": "30 min",
      "why": "Why this matters"
    }
  ],
  "motivation": "Tailored motivational message",
  "tone": "strict|supportive|balanced",
  "warnings": ["Watch out for phone distractions"],
  "adjustments": "Based on yesterday, I'm giving you fewer tasks"
}`;
