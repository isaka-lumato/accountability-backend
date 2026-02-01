import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { generateDailyPlan, getTodayPlan } from './service';

const router = Router();

// Request validation schema
const PlanRequestSchema = z.object({
    goals: z.array(z.string()).optional(),
    constraints: z.array(z.string()).optional(),
}).optional();

/**
 * POST /plan/daily
 * Generate a daily plan based on memory and goals
 */
router.post('/daily', async (req: Request, res: Response) => {
    try {
        // Validate request body
        const validation = PlanRequestSchema.safeParse(req.body);
        if (!validation.success) {
            return res.status(400).json({
                error: 'Validation failed',
                details: validation.error.errors,
            });
        }

        // Generate the plan
        const result = await generateDailyPlan(validation.data || {});

        return res.status(200).json(result);
    } catch (error) {
        console.error('Planning error:', error);
        return res.status(500).json({
            error: 'Failed to generate plan',
            message: error instanceof Error ? error.message : 'Unknown error',
        });
    }
});

/**
 * GET /plan/daily
 * Get today's existing plan
 */
router.get('/daily', async (_req: Request, res: Response) => {
    try {
        const plan = await getTodayPlan();

        if (!plan) {
            return res.status(404).json({
                error: 'No plan found for today',
                message: 'Use POST /plan/daily to generate a plan',
            });
        }

        return res.status(200).json(plan);
    } catch (error) {
        console.error('Get plan error:', error);
        return res.status(500).json({
            error: 'Failed to get plan',
            message: error instanceof Error ? error.message : 'Unknown error',
        });
    }
});

export default router;
