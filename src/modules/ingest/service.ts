import { prisma } from '../../shared/db';
import { generateWithSchema } from '../../shared/llm';
import { buildFullMemoryContext, getOrCreateTodayMemory } from '../memory';
import { IngestResponseSchema, IngestResponse, INGEST_SYSTEM_PROMPT } from './types';

export interface IngestInput {
    text: string;
}

export interface IngestResult {
    id: string;
    intent: string;
    mood: string;
    summary: string;
    tasks_extracted: Array<{ title: string; priority: string; type: string }>;
    blockers: string[];
    excuses_detected: string[];
    wins_detected: string[];
    needs_response: boolean;
    urgency: string;
}

/**
 * Process raw natural language input
 * This is the main brain entry point
 */
export async function processIngest(input: IngestInput): Promise<IngestResult> {
    // 1. Get memory context
    const memoryContext = await buildFullMemoryContext();

    // 2. Build the prompt with memory
    const systemPrompt = INGEST_SYSTEM_PROMPT.replace('{MEMORY_CONTEXT}', memoryContext);

    // 3. Call Gemini to analyze the input
    const aiResponse: IngestResponse = await generateWithSchema(
        systemPrompt,
        input.text,
        IngestResponseSchema
    );

    // 4. Get or create today's memory
    const todayMemory = await getOrCreateTodayMemory();

    // 5. Store the raw entry with extracted data
    const entry = await prisma.dailyEntry.create({
        data: {
            text: input.text,
            intent: aiResponse.intent,
            mood: aiResponse.mood,
            summary: aiResponse.summary,
            blockers: aiResponse.blockers,
            extractedTasks: aiResponse.tasks_extracted,
            dailyMemoryId: todayMemory.id,
        },
    });

    // 6. Create task records for extracted tasks
    const todoTasks = aiResponse.tasks_extracted.filter(t => t.type === 'todo');
    if (todoTasks.length > 0) {
        await prisma.task.createMany({
            data: todoTasks.map(task => ({
                title: task.title,
                priority: task.priority,
                status: 'pending',
                source: 'ingest',
                scheduledFor: new Date(),
                dailyMemoryId: todayMemory.id,
            })),
        });
    }

    // 7. Update completed/skipped task counts
    const doneTasks = aiResponse.tasks_extracted.filter(t => t.type === 'done').length;
    const skippedTasks = aiResponse.tasks_extracted.filter(t => t.type === 'skipped').length;

    if (doneTasks > 0 || skippedTasks > 0) {
        await prisma.dailyMemory.update({
            where: { id: todayMemory.id },
            data: {
                tasksCompleted: { increment: doneTasks },
                tasksMissed: { increment: skippedTasks },
                overallMood: aiResponse.mood,
                excuses: { push: aiResponse.excuses_detected },
                wins: { push: aiResponse.wins_detected },
            },
        });
    }

    return {
        id: entry.id,
        intent: aiResponse.intent,
        mood: aiResponse.mood,
        summary: aiResponse.summary,
        tasks_extracted: aiResponse.tasks_extracted,
        blockers: aiResponse.blockers,
        excuses_detected: aiResponse.excuses_detected,
        wins_detected: aiResponse.wins_detected,
        needs_response: aiResponse.needs_response,
        urgency: aiResponse.urgency,
    };
}
