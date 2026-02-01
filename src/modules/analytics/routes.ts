import { Router, Request, Response } from 'express';
import { getAnalytics } from './service';

const router = Router();

/**
 * GET /analytics
 * Get structured analytics metrics (no AI call)
 */
router.get('/', async (_req: Request, res: Response) => {
    try {
        const analytics = await getAnalytics();
        return res.status(200).json(analytics);
    } catch (error) {
        console.error('Analytics error:', error);
        return res.status(500).json({
            error: 'Failed to get analytics',
            message: error instanceof Error ? error.message : 'Unknown error',
        });
    }
});

export default router;
