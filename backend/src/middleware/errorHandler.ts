import { Request, Response, NextFunction, RequestHandler } from 'express';
import { ZodError } from 'zod';
import logger from '../config/logger';

export class AppError extends Error {
  statusCode: number;
  isOperational: boolean;

  constructor(message: string, statusCode = 500, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    Object.setPrototypeOf(this, AppError.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Wraps async route handlers to catch errors and pass to next()
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void | Response>
): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * 404 handler - place before global error handler
 */
export function notFoundHandler(req: Request, res: Response, next: NextFunction): void {
  const error = new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404);
  next(error);
}

/**
 * Global error handler - place last in middleware chain
 */
export function globalErrorHandler(
  err: Error,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
): void {
  let statusCode = 500;
  let message = 'Internal server error';
  let details: unknown = undefined;

  // AppError (operational errors we threw intentionally)
  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;

    if (!err.isOperational) {
      logger.error('Non-operational AppError', {
        message: err.message,
        stack: err.stack,
        path: req.path,
        method: req.method,
      });
    } else {
      logger.warn('Operational error', {
        message: err.message,
        statusCode,
        path: req.path,
        method: req.method,
      });
    }
  }
  // Zod validation errors
  else if (err instanceof ZodError) {
    statusCode = 400;
    message = 'Validation error';
    details = err.errors.map((e) => ({
      field: e.path.join('.'),
      message: e.message,
      code: e.code,
    }));

    logger.debug('Validation error', {
      errors: details,
      path: req.path,
      method: req.method,
      body: req.body,
    });
  }
  // Mongoose duplicate key error
  else if ((err as NodeJS.ErrnoException).name === 'MongoServerError' && (err as { code?: number }).code === 11000) {
    statusCode = 409;
    const keyValue = (err as { keyValue?: Record<string, unknown> }).keyValue;
    const field = keyValue ? Object.keys(keyValue)[0] : 'field';
    message = `Duplicate value for ${field}. This record already exists.`;

    logger.debug('Duplicate key error', {
      keyValue,
      path: req.path,
    });
  }
  // Mongoose validation error
  else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Database validation error';
    const mongooseErr = err as { errors?: Record<string, { message: string }> };
    details = Object.values(mongooseErr.errors || {}).map((e) => e.message);
  }
  // Mongoose CastError (invalid ObjectId, etc.)
  else if (err.name === 'CastError') {
    statusCode = 400;
    const castErr = err as { path?: string; value?: unknown };
    message = `Invalid value for field ${castErr.path}: ${castErr.value}`;
  }
  // JWT errors
  else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token expired';
  }
  // Unknown errors
  else {
    logger.error('Unhandled error', {
      name: err.name,
      message: err.message,
      stack: process.env.NODE_ENV !== 'production' ? err.stack : undefined,
      path: req.path,
      method: req.method,
    });
  }

  const responseBody: Record<string, unknown> = {
    success: false,
    error: message,
  };

  if (details) {
    responseBody.details = details;
  }

  if (process.env.NODE_ENV !== 'production' && err.stack) {
    responseBody.stack = err.stack;
  }

  res.status(statusCode).json(responseBody);
}
