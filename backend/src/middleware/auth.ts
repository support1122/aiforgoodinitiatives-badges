import { Request, Response, NextFunction } from 'express';
import { createClerkClient, verifyToken as clerkVerifyToken } from '@clerk/backend';
import logger from '../config/logger';

// Extend Express Request to include auth
declare global {
  namespace Express {
    interface Request {
      auth?: {
        userId: string;
        sessionId?: string;
      };
    }
  }
}

let clerkClient: ReturnType<typeof createClerkClient> | null = null;

function getClerkClient(): ReturnType<typeof createClerkClient> {
  if (!clerkClient) {
    const secretKey = process.env.CLERK_SECRET_KEY;
    if (!secretKey) {
      throw new Error('CLERK_SECRET_KEY environment variable is not set');
    }
    clerkClient = createClerkClient({ secretKey });
  }
  return clerkClient;
}

async function verifyClerkToken(token: string): Promise<{ userId: string; sessionId?: string }> {
  const clerk = getClerkClient();

  // verifyToken validates the JWT and returns the payload
  void clerk; // clerk client initialized for future use
  const payload = await clerkVerifyToken(token, {
    secretKey: process.env.CLERK_SECRET_KEY!,
  });

  if (!payload || !payload.sub) {
    throw new Error('Invalid token payload');
  }

  return {
    userId: payload.sub,
    sessionId: payload.sid as string | undefined,
  };
}

/**
 * requireAuth middleware - throws 401 if no valid Bearer token
 */
export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        success: false,
        error: 'Authentication required. Please provide a Bearer token.',
      });
      return;
    }

    const token = authHeader.slice(7); // Remove "Bearer " prefix

    if (!token) {
      res.status(401).json({
        success: false,
        error: 'Bearer token is empty.',
      });
      return;
    }

    const authData = await verifyClerkToken(token);
    req.auth = authData;

    next();
  } catch (error) {
    const err = error as Error;
    logger.warn('Authentication failed', {
      error: err.message,
      path: req.path,
      method: req.method,
      ip: req.ip,
    });

    if (
      err.message.includes('expired') ||
      err.message.includes('invalid') ||
      err.message.includes('signature')
    ) {
      res.status(401).json({
        success: false,
        error: 'Invalid or expired token. Please sign in again.',
      });
      return;
    }

    res.status(401).json({
      success: false,
      error: 'Authentication failed.',
    });
  }
}

/**
 * optionalAuth middleware - attaches auth if token present, continues regardless
 */
export async function optionalAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      next();
      return;
    }

    const token = authHeader.slice(7);

    if (!token) {
      next();
      return;
    }

    const authData = await verifyClerkToken(token);
    req.auth = authData;
  } catch (error) {
    // Silent fail for optional auth - just continue without auth
    logger.debug('Optional auth token invalid, continuing without auth', {
      path: req.path,
    });
  }

  next();
}
