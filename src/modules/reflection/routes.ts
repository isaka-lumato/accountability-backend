import { Router, Request, Response } from 'express';
import { generateDailyReflection, getTodayReflection } from './service';

const router = Router();

/**
 * POST /reflect/daily
 * Generate end-of-day reflection and evaluation
 */
router.post('/daily', async (_req: Request, res: Response) => {
    try {
        const result = await generateDailyReflection();
        return res.status(200).json(result);
    } catch (error) {
        console.error('Reflection error:', error);
        return res.status(500).json({
            error: 'Failed to generate reflection',
            message: error instanceof Error ? error.message : 'Unknown error',
        });
    }
});

/**
 * GET /reflect/daily
 * Get today's existing reflection
 */
router.get('/daily', async (_req: Request, res: Response) => {
    try {
        const reflection = await getTodayReflection();

        if (!reflection || !reflection.honestyScore) {
            return res.status(404).json({
                error: 'No reflection found for today',
                message: 'Use POST /reflect/daily to generate a reflection',
            });
        }

        return res.status(200).json(reflection);
    } catch (error) {
        console.error('Get reflection error:', error);
        return res.status(500).json({
            error: 'Failed to get reflection',
            message: error instanceof Error ? error.message : 'Unknown error',
        });
    }
});

export default router;
