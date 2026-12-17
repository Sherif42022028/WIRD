import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';

/**
 * Privacy-conscious HTTP request logger.
 * Logs method, path, status, and latency only — never authorization headers,
 * credentials, request bodies, or user PII.
 */
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  if (env.NODE_ENV === 'test') {
    next();
    return;
  }

  const start = Date.now();
  res.on('finish', () => {
    const durationMs = Date.now() - start;
    console.info(`[wird/api] ${req.method} ${req.path} ${res.statusCode} ${durationMs}ms`);
  });
  next();
}
