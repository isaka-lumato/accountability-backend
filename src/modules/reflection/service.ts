import { prisma } from '../../shared/db';
import { generateWithSchema } from '../../shared/llm';
import {
    buildFullMemoryContext,
    getOrCreateTodayMemory,
    getOrCreateIdentityMemory,
    updateIdentityMemory,
    updateDailyMemory
} from '../memory';
import { getTodayPlan } from '../planning';
import { ReflectionResponseSchema, ReflectionResponse, REFLECTION_SYSTEM_PROMPT } from './types';
import { getStartOfDay, getEndOfDay } from '../../shared/utils';

export interface ReflectionResult extends ReflectionResponse {
    id: string;
    date: string;
}

/**
 * Generate end-of-day reflection and evaluation
 */
export async function generateDailyReflection(): Promise<ReflectionResult> {
    // 1. Get memory context
    const memoryContext = await buildFullMemoryContext();
    const todayMemory = await getOrCreateTodayMemory();
    const todayPlan = await getTodayPlan();
    const identity = await getOrCreateIdentityMemory();

    // 2. Get today's entries
    const today = getStartOfDay();
    const entries = await prisma.dailyEntry.findMany({
        where: {
            createdAt: {
                gte: today,
                lte: getEndOfDay(),
            },
        },
        orderBy: { createdAt: 'asc' },
    });

    // 3. Get today's tasks
    const tasks = await prisma.task.findMany({
        where: { scheduledFor: today },
    });

    // 4. Build context strings
    const todayPlanStr = todayPlan
        ? `Focus: ${todayPlan.focus}\nTasks: ${JSON.stringify(todayPlan.tasks, null, 2)}`
        : 'No plan was created for today.';

    const entriesStr = entries.length > 0
        ? entries.map(e => `[${e.createdAt.toLocaleTimeString()}] ${e.intent}: ${e.text}`).join('\n\n')
        : 'No entries recorded today.';

    // 5. Build the prompt
    let systemPrompt = REFLECTION_SYSTEM_PROMPT
        .replace('{MEMORY_CONTEXT}', memoryContext)
        .replace('{TODAY_PLAN}', todayPlanStr)
        .replace('{TODAY_ENTRIES}', entriesStr);

    // 6. User prompt with task summary
    const completedTasks = tasks.filter(t => t.status === 'completed').length;
    const totalTasks = tasks.length;

    const userPrompt = `Evaluate my day.
  
Tasks completed: ${completedTasks}/${totalTasks}
Entries recorded: ${entries.length}
Current mood from last entry: ${entries[entries.length - 1]?.mood || 'unknown'}`;

    // 7. Call Gemini
    const aiResponse: ReflectionResponse = await generateWithSchema(
        systemPrompt,
        userPrompt,
        ReflectionResponseSchema
    );

    // 8. Update daily memory with reflection
    await updateDailyMemory(today, {
        honestyScore: aiResponse.honesty_score,
        alignmentScore: aiResponse.alignment_score,
        effortScore: aiResponse.effort_score,
        summary: aiResponse.summary,
        feedback: aiResponse.feedback,
        consequence: aiResponse.consequence,
        wins: aiResponse.wins,
        excuses: aiResponse.excuse_patterns,
    });

    // 9. Update identity memory if patterns detected
    if (aiResponse.identity_updates) {
        const updates = aiResponse.identity_updates;
        await updateIdentityMemory({
            disciplineLevel: Math.max(0, Math.min(1, identity.disciplineLevel + (updates.discipline_delta || 0))),
            consistencyLevel: Math.max(0, Math.min(1, identity.consistencyLevel + (updates.consistency_delta || 0))),
            recommendedTone: aiResponse.recommended_tone_tomorrow,
            commonFailures: [...new Set([...identity.commonFailures, ...aiResponse.failures])].slice(-10),
            commonExcuses: [...new Set([...identity.commonExcuses, ...aiResponse.excuse_patterns])].slice(-10),
        });
    }

    return {
        id: todayMemory.id,
        date: today.toISOString().split('T')[0],
        ...aiResponse,
    };
}

/**
 * Get today's reflection if already done
 */
export async function getTodayReflection() {
    const today = getStartOfDay();
    return prisma.dailyMemory.findUnique({
        where: { date: today },
        select: {
            id: true,
            date: true,
            honestyScore: true,
            alignmentScore: true,
            effortScore: true,
            summary: true,
            feedback: true,
            consequence: true,
            wins: true,
            excuses: true,
        },
    });
}
