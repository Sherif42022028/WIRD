import { Router, type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { requireAuth } from '../../middleware/authMiddleware';
import { sendSuccess } from '../../utils/apiResponse';
import {
  getUserProfileById,
  loginUser,
  logoutUserSession,
  refreshUserSession,
  registerUser,
} from './auth.service';

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  password: z.string().min(8).max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(128),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(16),
});

export const authRouter = Router();

authRouter.post('/register', (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = registerSchema.parse(req.body);
    const result = registerUser(body);
    sendSuccess(res, result, 201);
  } catch (err) {
    next(err);
  }
});

authRouter.post('/login', (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = loginSchema.parse(req.body);
    const result = loginUser(body);
    sendSuccess(res, result, 200);
  } catch (err) {
    next(err);
  }
});

authRouter.post('/refresh', (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = refreshSchema.parse(req.body);
    const result = refreshUserSession(body.refreshToken);
    sendSuccess(res, result, 200);
  } catch (err) {
    next(err);
  }
});

authRouter.post('/logout', (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = refreshSchema.parse(req.body);
    const result = logoutUserSession(body.refreshToken);
    sendSuccess(res, result, 200);
  } catch (err) {
    next(err);
  }
});

authRouter.get('/me', requireAuth, (req: Request, res: Response, next: NextFunction) => {
  try {
    const profile = getUserProfileById(req.authUser!.id);
    sendSuccess(res, profile, 200);
  } catch (err) {
    next(err);
  }
});
