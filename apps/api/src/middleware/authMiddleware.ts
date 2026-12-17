import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import type { AdminRole, UserRole } from '@wird/shared-types';
import { env } from '../config/env';
import { AppError } from './errorHandler';

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      authUser?: AuthenticatedUser;
    }
  }
}

interface AccessTokenPayload {
  sub: string;
  email: string;
  name: string;
  role: UserRole;
  type: 'access';
}

export function verifyAccessJwt(token: string): AuthenticatedUser {
  try {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenPayload;
    if (!decoded || decoded.type !== 'access' || !decoded.sub) {
      throw new AppError(401, 'INVALID_ACCESS_TOKEN', 'Access token is invalid.');
    }
    return {
      id: decoded.sub,
      email: decoded.email,
      name: decoded.name,
      role: decoded.role,
    };
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(401, 'INVALID_ACCESS_TOKEN', 'Access token is invalid or expired.');
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    next(new AppError(401, 'UNAUTHORIZED', 'Bearer access token is required.'));
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    next(new AppError(401, 'UNAUTHORIZED', 'Bearer access token is empty.'));
    return;
  }

  try {
    req.authUser = verifyAccessJwt(token);
    next();
  } catch (err) {
    next(err);
  }
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const token = header.slice('Bearer '.length).trim();
    if (token) {
      try {
        req.authUser = verifyAccessJwt(token);
      } catch {
        // Ignore invalid optional token on public endpoints
      }
    }
  }
  next();
}

export function requireAdminRole(...allowedRoles: AdminRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      next(new AppError(401, 'UNAUTHORIZED', 'Authentication is required.'));
      return;
    }

    const role = req.authUser.role;
    const isAllowed =
      role === 'SUPER_ADMIN' ||
      (allowedRoles.length === 0
        ? role === 'CONTENT_EDITOR' || role === 'RELIGIOUS_CONTENT_REVIEWER'
        : allowedRoles.includes(role as AdminRole));

    if (!isAllowed) {
      next(
        new AppError(
          403,
          'FORBIDDEN_ROLE',
          `Role "${role}" does not have permission to perform this action.`,
        ),
      );
      return;
    }

    next();
  };
}
