import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { processIngest } from './service';

const router = Router();

// Request validation schema
const IngestRequestSchema = z.object({
    text: z.string().min(1, 'Text is required').max(10000, 'Text too long'),
});

/**
 * POST /ingest
 * Primary brain entry point - accepts raw natural language
 */
router.post('/', async (req: Request, res: Response) => {
    try {
        // Validate request body
        const validation = IngestRequestSchema.safeParse(req.body);
        if (!validation.success) {
            return res.status(400).json({
                error: 'Validation failed',
                details: validation.error.errors,
            });
        }

        // Process the input
        const result = await processIngest(validation.data);

        return res.status(200).json(result);
    } catch (error) {
        console.error('Ingest error:', error);
        return res.status(500).json({
            error: 'Failed to process input',
            message: error instanceof Error ? error.message : 'Unknown error',
        });
    }
});

export default router;
