import { prisma } from '../../shared/db';
import { getStartOfDay, getEndOfDay, getYesterday, getStartOfWeek, getEndOfWeek } from '../../shared/utils';

/**
 * Get or create today's daily memory
 */
export async function getOrCreateTodayMemory() {
    const today = getStartOfDay();

    let memory = await prisma.dailyMemory.findUnique({
        where: { date: today },
        include: { entries: true, tasks: true },
    });

    if (!memory) {
        memory = await prisma.dailyMemory.create({
            data: { date: today },
            include: { entries: true, tasks: true },
        });
    }

    return memory;
}

/**
 * Get yesterday's memory summary
 */
export async function getYesterdayMemory() {
    const yesterday = getStartOfDay(getYesterday());

    return prisma.dailyMemory.findUnique({
        where: { date: yesterday },
        include: { entries: true, tasks: true },
    });
}

/**
 * Get current week's memory
 */
export async function getCurrentWeekMemory() {
    const weekStart = getStartOfWeek();

    return prisma.weeklyMemory.findUnique({
        where: { weekStart },
    });
}

/**
 * Get or create identity memory (singleton for single user)
 */
export async function getOrCreateIdentityMemory() {
    let identity = await prisma.identityMemory.findFirst();

    if (!identity) {
        identity = await prisma.identityMemory.create({
            data: {
                disciplineLevel: 0.5,
                consistencyLevel: 0.5,
                honestyLevel: 0.5,
                recommendedTone: 'balanced',
            },
        });
    }

    return identity;
}

/**
 * Update identity memory with new patterns
 */
export async function updateIdentityMemory(updates: {
    disciplineLevel?: number;
    consistencyLevel?: number;
    honestyLevel?: number;
    commonFailures?: string[];
    commonExcuses?: string[];
    motivationTriggers?: string[];
    avoidancePatterns?: string[];
    strengths?: string[];
    weaknesses?: string[];
    recommendedTone?: string;
}) {
    const identity = await getOrCreateIdentityMemory();

    return prisma.identityMemory.update({
        where: { id: identity.id },
        data: updates,
    });
}

/**
 * Get recent entries (last N days)
 */
export async function getRecentEntries(days: number = 7) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    return prisma.dailyEntry.findMany({
        where: {
            createdAt: { gte: startDate },
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
    });
}

/**
 * Build a memory context string for AI prompts
 */
export async function buildFullMemoryContext(): Promise<string> {
    const [yesterday, weekMemory, identity, recentEntries] = await Promise.all([
        getYesterdayMemory(),
        getCurrentWeekMemory(),
        getOrCreateIdentityMemory(),
        getRecentEntries(3),
    ]);

    const parts: string[] = [];

    // Identity info
    if (identity) {
        parts.push(`## User Profile
- Discipline Level: ${(identity.disciplineLevel * 100).toFixed(0)}%
- Consistency Level: ${(identity.consistencyLevel * 100).toFixed(0)}%
- Honesty Level: ${(identity.honestyLevel * 100).toFixed(0)}%
- Recommended Tone: ${identity.recommendedTone}
- Common Failures: ${identity.commonFailures.join(', ') || 'None identified'}
- Common Excuses: ${identity.commonExcuses.join(', ') || 'None identified'}
- Strengths: ${identity.strengths.join(', ') || 'Not yet identified'}
- Weaknesses: ${identity.weaknesses.join(', ') || 'Not yet identified'}`);
    }

    // Weekly summary
    if (weekMemory) {
        parts.push(`## This Week
- Average Completion: ${weekMemory.averageCompletion ? (weekMemory.averageCompletion * 100).toFixed(0) + '%' : 'N/A'}
- Consistency Score: ${weekMemory.consistencyScore ? (weekMemory.consistencyScore * 100).toFixed(0) + '%' : 'N/A'}
- Mood Trend: ${weekMemory.moodTrend || 'Unknown'}
- Patterns: ${weekMemory.patterns || 'None detected'}`);
    }

    // Yesterday's summary
    if (yesterday) {
        parts.push(`## Yesterday
- Mood: ${yesterday.overallMood || 'Unknown'}
- Tasks Completed: ${yesterday.tasksCompleted}
- Tasks Missed: ${yesterday.tasksMissed}
- Excuses: ${yesterday.excuses.join(', ') || 'None'}
- Wins: ${yesterday.wins.join(', ') || 'None'}
- Summary: ${yesterday.summary || 'No summary'}`);
    }

    // Recent activity
    if (recentEntries.length > 0) {
        const recent = recentEntries.slice(0, 5).map(e =>
            `- [${e.createdAt.toLocaleDateString()}] ${e.intent || 'unknown'}: ${e.summary || e.text.substring(0, 100)}`
        ).join('\n');
        parts.push(`## Recent Activity\n${recent}`);
    }

    return parts.length > 0 ? parts.join('\n\n') : 'No prior memory available. This is a new user.';
}

/**
 * Update daily memory with new data
 */
export async function updateDailyMemory(date: Date, updates: {
    overallMood?: string;
    tasksCompleted?: number;
    tasksMissed?: number;
    excuses?: string[];
    wins?: string[];
    summary?: string;
    honestyScore?: number;
    alignmentScore?: number;
    effortScore?: number;
    feedback?: string;
    consequence?: string;
}) {
    const dayStart = getStartOfDay(date);

    return prisma.dailyMemory.upsert({
        where: { date: dayStart },
        update: updates,
        create: {
            date: dayStart,
            ...updates,
        },
    });
}
