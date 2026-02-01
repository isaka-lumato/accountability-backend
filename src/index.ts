import dotenv from 'dotenv';
dotenv.config({ override: true });
import express from 'express';
import { prisma } from './shared/db';
import { ingestRouter } from './modules/ingest';
import { planningRouter } from './modules/planning';
import { reflectionRouter } from './modules/reflection';
import { analyticsRouter } from './modules/analytics';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());

// Request logging
app.use((req, _res, next) => {
    console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
    next();
});

// Health check
app.get('/health', (_req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        version: '1.0.0',
    });
});

// API Routes
app.use('/ingest', ingestRouter);
app.use('/plan', planningRouter);
app.use('/reflect', reflectionRouter);
app.use('/analytics', analyticsRouter);

// 404 handler
app.use((_req, res) => {
    res.status(404).json({
        error: 'Not Found',
        message: 'The requested endpoint does not exist',
    });
});

// Error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('Unhandled error:', err);
    res.status(500).json({
        error: 'Internal Server Error',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong',
    });
});

// Graceful shutdown
async function shutdown() {
    console.log('Shutting down gracefully...');
    await prisma.$disconnect();
    process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

// Start server
app.listen(PORT, () => {
    console.log(`
╔═══════════════════════════════════════════════════════════╗
║     AI Accountability Backend - MVP                        ║
║     Server running on http://localhost:${PORT}               ║
╠═══════════════════════════════════════════════════════════╣
║  Endpoints:                                                ║
║    POST /ingest        - Process natural language input    ║
║    POST /plan/daily    - Generate daily plan               ║
║    GET  /plan/daily    - Get today's plan                  ║
║    POST /reflect/daily - End-of-day reflection             ║
║    GET  /reflect/daily - Get today's reflection            ║
║    GET  /analytics     - Get structured metrics            ║
║    GET  /health        - Health check                      ║
╚═══════════════════════════════════════════════════════════╝
  `);
});

export default app;
