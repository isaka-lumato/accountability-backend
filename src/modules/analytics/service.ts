import { prisma } from '../../shared/db';
import { getStartOfDay, getStartOfWeek, getEndOfWeek, average, topOccurrences } from '../../shared/utils';

export interface AnalyticsResult {
    // Daily metrics
    daily: {
        date: string;
        tasks_completed: number;
        tasks_missed: number;
        completion_rate: number;
        entries_count: number;
        mood: string | null;
    };

    // Weekly metrics
    weekly: {
        week_start: string;
        week_end: string;
        average_completion: number;
        consistency_score: number;
        total_tasks: number;
        total_entries: number;
        mood_distribution: Record<string, number>;
        top_excuses: string[];
        top_wins: string[];
    };

    // Overall/Identity metrics
    overall: {
        discipline_level: number;
        consistency_level: number;
        honesty_level: number;
        recommended_tone: string;
        common_failures: string[];
        common_excuses: string[];
        strengths: string[];
        weaknesses: string[];
    };

    // Trend analysis
    trends: {
        completion_trend: 'improving' | 'declining' | 'stable';
        mood_trend: 'improving' | 'declining' | 'stable';
        days_tracked: number;
    };
}

/**
 * Get analytics data - no AI call, pure database aggregation
 */
export async function getAnalytics(): Promise<AnalyticsResult> {
    const today = getStartOfDay();
    const weekStart = getStartOfWeek();
    const weekEnd = getEndOfWeek();

    // Get today's memory
    const todayMemory = await prisma.dailyMemory.findUnique({
        where: { date: today },
        include: { entries: true, tasks: true },
    });

    // Get this week's daily memories
    const weekMemories = await prisma.dailyMemory.findMany({
        where: {
            date: { gte: weekStart, lte: weekEnd },
        },
        include: { entries: true, tasks: true },
        orderBy: { date: 'asc' },
    });

    // Get identity memory
    const identity = await prisma.identityMemory.findFirst();

    // Get last 14 days for trend analysis
    const twoWeeksAgo = new Date();
    twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);

    const recentMemories = await prisma.dailyMemory.findMany({
        where: { date: { gte: twoWeeksAgo } },
        orderBy: { date: 'asc' },
    });

    // Calculate daily metrics
    const todayTasks = todayMemory?.tasks || [];
    const todayCompleted = todayTasks.filter(t => t.status === 'completed').length;
    const todayMissed = todayTasks.filter(t => t.status === 'skipped').length;

    const daily = {
        date: today.toISOString().split('T')[0],
        tasks_completed: todayMemory?.tasksCompleted || todayCompleted,
        tasks_missed: todayMemory?.tasksMissed || todayMissed,
        completion_rate: todayTasks.length > 0 ? todayCompleted / todayTasks.length : 0,
        entries_count: todayMemory?.entries.length || 0,
        mood: todayMemory?.overallMood || null,
    };

    // Calculate weekly metrics
    const allWeekExcuses = weekMemories.flatMap(m => m.excuses);
    const allWeekWins = weekMemories.flatMap(m => m.wins);
    const weeklyMoods = weekMemories.map(m => m.overallMood).filter(Boolean) as string[];

    const moodDistribution = weeklyMoods.reduce((acc, mood) => {
        acc[mood] = (acc[mood] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);

    const weeklyCompletionRates = weekMemories.map(m => {
        const total = m.tasksCompleted + m.tasksMissed;
        return total > 0 ? m.tasksCompleted / total : 0;
    });

    const weekly = {
        week_start: weekStart.toISOString().split('T')[0],
        week_end: weekEnd.toISOString().split('T')[0],
        average_completion: average(weeklyCompletionRates),
        consistency_score: calcConsistency(weeklyCompletionRates),
        total_tasks: weekMemories.reduce((sum, m) => sum + m.tasksCompleted + m.tasksMissed, 0),
        total_entries: weekMemories.reduce((sum, m) => sum + m.entries.length, 0),
        mood_distribution: moodDistribution,
        top_excuses: topOccurrences(allWeekExcuses, 5),
        top_wins: topOccurrences(allWeekWins, 5),
    };

    // Overall/Identity metrics
    const overall = {
        discipline_level: identity?.disciplineLevel || 0.5,
        consistency_level: identity?.consistencyLevel || 0.5,
        honesty_level: identity?.honestyLevel || 0.5,
        recommended_tone: identity?.recommendedTone || 'balanced',
        common_failures: identity?.commonFailures || [],
        common_excuses: identity?.commonExcuses || [],
        strengths: identity?.strengths || [],
        weaknesses: identity?.weaknesses || [],
    };

    // Trend analysis
    const firstWeek = recentMemories.slice(0, 7);
    const secondWeek = recentMemories.slice(7);

    const firstWeekAvg = average(firstWeek.map(m => {
        const total = m.tasksCompleted + m.tasksMissed;
        return total > 0 ? m.tasksCompleted / total : 0;
    }));

    const secondWeekAvg = average(secondWeek.map(m => {
        const total = m.tasksCompleted + m.tasksMissed;
        return total > 0 ? m.tasksCompleted / total : 0;
    }));

    let completionTrend: 'improving' | 'declining' | 'stable' = 'stable';
    if (secondWeekAvg - firstWeekAvg > 0.1) completionTrend = 'improving';
    else if (firstWeekAvg - secondWeekAvg > 0.1) completionTrend = 'declining';

    const trends = {
        completion_trend: completionTrend,
        mood_trend: 'stable' as const, // TODO: implement mood trend analysis
        days_tracked: recentMemories.length,
    };

    return { daily, weekly, overall, trends };
}

/**
 * Calculate consistency score (how stable are completion rates)
 */
function calcConsistency(rates: number[]): number {
    if (rates.length < 2) return 0;

    const avg = average(rates);
    const variance = average(rates.map(r => Math.pow(r - avg, 2)));
    const stdDev = Math.sqrt(variance);

    // Lower std dev = higher consistency
    // Max consistency when stdDev = 0, min when stdDev >= 0.5
    return Math.max(0, 1 - stdDev * 2);
}
