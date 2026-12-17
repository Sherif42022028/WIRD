import type { NextFunction, Request, Response } from 'express';
import { getHealthStatus } from '../services/health.service';
import { sendSuccess } from '../utils/apiResponse';

export async function healthController(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const status = await getHealthStatus();
    sendSuccess(res, status, 200);
  } catch (error) {
    next(error);
  }
}
