import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';

import logger from './config/logger';
import { connectDatabase } from './config/database';
import { notFoundHandler, globalErrorHandler } from './middleware/errorHandler';

import certificationRoutes from './routes/certifications';
import aiRoutes from './routes/ai';
import userRoutes from './routes/users';

import { startScrapeJob } from './jobs/scrapeJob';

const app = express();
const PORT = parseInt(process.env.PORT || '3001', 10);

// ─── Security Middleware ───────────────────────────────────────────────────────

app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      scriptSrc: ["'self'"],
    },
  },
}));

// ─── CORS ─────────────────────────────────────────────────────────────────────

const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:3000',
  'http://localhost:3000',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (mobile apps, curl, etc.)
      if (!origin) return callback(null, true);

      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      logger.warn('CORS blocked request from origin', { origin });
      callback(new Error(`CORS policy: origin ${origin} not allowed`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    maxAge: 86400, // Cache preflight for 24h
  })
);

// ─── Body Parsing ─────────────────────────────────────────────────────────────

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ─── Rate Limiting ─────────────────────────────────────────────────────────────

// General rate limiter: 100 requests per 15 minutes
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: {
    success: false,
    error: 'Too many requests from this IP. Please try again in 15 minutes.',
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === '/health', // Don't rate limit health checks
});

// Strict AI rate limiter: 20 requests per 15 minutes
const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: {
    success: false,
    error: 'AI rate limit exceeded. Please wait before making more AI requests.',
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    // Rate limit by user ID if authenticated, otherwise by IP
    const userId = (req as express.Request & { auth?: { userId?: string } }).auth?.userId;
    return userId || req.ip || 'unknown';
  },
});

app.use(generalLimiter);
app.use('/api/ai', aiLimiter);

// ─── Request Logging ──────────────────────────────────────────────────────────

app.use((req, _res, next) => {
  logger.debug('Incoming request', {
    method: req.method,
    path: req.path,
    ip: req.ip,
    userAgent: req.headers['user-agent']?.slice(0, 100),
  });
  next();
});

// ─── Health Check ─────────────────────────────────────────────────────────────

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV,
    version: '1.0.0',
  });
});

// ─── API Routes ───────────────────────────────────────────────────────────────

app.use('/api/certifications', certificationRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/users', userRoutes);

// ─── API Root Info ────────────────────────────────────────────────────────────

app.get('/api', (_req, res) => {
  res.json({
    name: 'AI For Good Initiatives - Badge Directory API',
    version: '1.0.0',
    endpoints: [
      'GET /health',
      'GET /api/certifications',
      'GET /api/certifications/:id',
      'GET /api/certifications/providers',
      'GET /api/certifications/categories',
      'GET /api/certifications/trending',
      'GET /api/certifications/search/semantic',
      'POST /api/certifications/:id/enroll',
      'POST /api/ai/learning-path',
      'POST /api/ai/recommend',
      'POST /api/ai/chat',
      'POST /api/ai/describe',
      'GET /api/users/me',
      'PUT /api/users/me',
      'POST /api/users/bookmarks/:certId',
      'DELETE /api/users/bookmarks/:certId',
      'GET /api/users/bookmarks',
      'POST /api/users/progress/:certId',
      'GET /api/users/progress',
    ],
  });
});

// ─── 404 + Error Handlers ─────────────────────────────────────────────────────

app.use(notFoundHandler);
app.use(globalErrorHandler);

// ─── Start Server ─────────────────────────────────────────────────────────────

async function bootstrap(): Promise<void> {
  try {
    logger.info('Starting badges-backend...', {
      environment: process.env.NODE_ENV,
      port: PORT,
    });

    // Connect to MongoDB
    await connectDatabase();

    // Start HTTP server
    const server = app.listen(PORT, '0.0.0.0', () => {
      logger.info(`Server listening on port ${PORT}`, {
        url: `http://localhost:${PORT}`,
        environment: process.env.NODE_ENV,
      });
    });

    // Start cron jobs
    startScrapeJob();
    logger.info('Cron jobs started');

    // Graceful shutdown
    const shutdown = async (signal: string): Promise<void> => {
      logger.info(`${signal} received. Shutting down gracefully...`);
      server.close(async () => {
        logger.info('HTTP server closed');
        const { disconnectDatabase } = await import('./config/database');
        await disconnectDatabase();
        logger.info('Database disconnected. Process exiting.');
        process.exit(0);
      });

      // Force exit after 30s
      setTimeout(() => {
        logger.error('Forced shutdown after timeout');
        process.exit(1);
      }, 30000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled Promise Rejection', {
        reason: String(reason),
        promise: String(promise),
      });
    });

    process.on('uncaughtException', (error) => {
      logger.error('Uncaught Exception', {
        message: error.message,
        stack: error.stack,
      });
      process.exit(1);
    });
  } catch (error) {
    const err = error as Error;
    logger.error('Failed to start server', {
      message: err.message,
      stack: err.stack,
    });
    process.exit(1);
  }
}

bootstrap();

export default app;
