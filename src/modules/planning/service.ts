import { prisma } from '../../shared/db';
import { generateWithSchema } from '../../shared/llm';
import { buildFullMemoryContext, getOrCreateIdentityMemory } from '../memory';
import { DailyPlanResponseSchema, DailyPlanResponse, PLANNING_SYSTEM_PROMPT } from './types';
import { getStartOfDay, formatDate } from '../../shared/utils';

export interface PlanInput {
    goals?: string[];
    constraints?: string[];
}

export interface PlanResult extends DailyPlanResponse {
    id: string;
}

/**
 * Generate a daily plan based on memory and goals
 */
export async function generateDailyPlan(input: PlanInput = {}): Promise<PlanResult> {
    // 1. Get memory context
    const memoryContext = await buildFullMemoryContext();
    const identity = await getOrCreateIdentityMemory();

    // 2. Build the prompt with memory and goals
    let systemPrompt = PLANNING_SYSTEM_PROMPT.replace('{MEMORY_CONTEXT}', memoryContext);

    const goalsText = input.goals && input.goals.length > 0
        ? input.goals.map((g, i) => `${i + 1}. ${g}`).join('\n')
        : 'No specific goals provided. Create a balanced day.';

    systemPrompt = systemPrompt.replace('{USER_GOALS}', goalsText);

    // 3. Build user prompt with any constraints
    let userPrompt = `Generate my daily plan for today (${formatDate(new Date())}).`;
    if (input.constraints && input.constraints.length > 0) {
        userPrompt += `\n\nConstraints:\n${input.constraints.join('\n')}`;
    }

    // 4. Call Gemini to generate the plan
    const aiResponse: DailyPlanResponse = await generateWithSchema(
        systemPrompt,
        userPrompt,
        DailyPlanResponseSchema
    );

    // 5. Store the plan
    const today = getStartOfDay();
    const plan = await prisma.dailyPlan.upsert({
        where: { date: today },
        update: {
            tasks: aiResponse.tasks,
            motivation: aiResponse.motivation,
            tone: aiResponse.tone,
            focus: aiResponse.focus,
            contextSummary: memoryContext.substring(0, 500),
        },
        create: {
            date: today,
            tasks: aiResponse.tasks,
            motivation: aiResponse.motivation,
            tone: aiResponse.tone,
            focus: aiResponse.focus,
            contextSummary: memoryContext.substring(0, 500),
        },
    });

    // 6. Create task records for planned tasks
    await prisma.task.deleteMany({
        where: {
            scheduledFor: today,
            source: 'planning',
            status: 'pending',
        },
    });

    await prisma.task.createMany({
        data: aiResponse.tasks.map(task => ({
            title: task.title,
            description: task.description,
            priority: task.priority,
            status: 'pending',
            source: 'planning',
            scheduledFor: today,
        })),
    });

    return {
        id: plan.id,
        ...aiResponse,
    };
}

/**
 * Get today's existing plan if any
 */
export async function getTodayPlan() {
    const today = getStartOfDay();
    return prisma.dailyPlan.findUnique({
        where: { date: today },
    });
}
