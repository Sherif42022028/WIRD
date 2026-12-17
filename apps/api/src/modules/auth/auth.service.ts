import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import type { AuthResponseDTO, AuthUserDTO, UserRole } from '@wird/shared-types';
import { env } from '../../config/env';
import { getServerDb } from '../../database/serverStore';
import { AppError } from '../../middleware/errorHandler';
import {
  generateOpaqueToken,
  hashOpaqueToken,
  hashPasswordArgon2id,
  verifyPasswordArgon2id,
} from './password';

const ACCESS_TTL_SECONDS = 15 * 60; // 15 minutes
const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

interface RawUserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: string;
  created_at: string;
}

interface RawRefreshRow {
  id: string;
  user_id: string;
  family_id: string;
  token_hash: string;
  expires_at: string;
  revoked_at: string | null;
  replaced_by_id: string | null;
}

function mapUser(row: RawUserRow): AuthUserDTO {
  const role: UserRole =
    row.role === 'SUPER_ADMIN' ||
    row.role === 'CONTENT_EDITOR' ||
    row.role === 'RELIGIOUS_CONTENT_REVIEWER'
      ? row.role
      : 'USER';

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role,
    createdAt: row.created_at,
  };
}

function signAccessToken(user: AuthUserDTO): string {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      type: 'access',
    },
    env.JWT_ACCESS_SECRET,
    { expiresIn: ACCESS_TTL_SECONDS },
  );
}

function issueTokenPair(user: AuthUserDTO, existingFamilyId?: string): AuthResponseDTO {
  const db = getServerDb();
  const accessToken = signAccessToken(user);
  const refreshToken = generateOpaqueToken();
  const refreshId = `rt_${crypto.randomUUID()}`;
  const familyId = existingFamilyId ?? `fam_${crypto.randomUUID()}`;
  const now = new Date();
  const expiresAt = new Date(now.getTime() + REFRESH_TTL_MS).toISOString();

  db.prepare(`
    INSERT INTO refresh_tokens (
      id, user_id, family_id, token_hash, expires_at, created_at
    ) VALUES (?, ?, ?, ?, ?, ?);
  `).run(refreshId, user.id, familyId, hashOpaqueToken(refreshToken), expiresAt, now.toISOString());

  return {
    user,
    tokens: {
      accessToken,
      refreshToken,
      accessTokenExpiresInSeconds: ACCESS_TTL_SECONDS,
    },
  };
}

export function registerUser(input: {
  name: string;
  email: string;
  password: string;
  role?: UserRole;
}): AuthResponseDTO {
  const db = getServerDb();
  const normalizedEmail = input.email.trim().toLowerCase();
  const existing = db
    .prepare('SELECT id FROM users WHERE email = ?;')
    .get(normalizedEmail) as { id: string } | undefined;

  if (existing) {
    throw new AppError(409, 'EMAIL_ALREADY_REGISTERED', 'An account with this email already exists.');
  }

  const now = new Date().toISOString();
  const id = `usr_${crypto.randomUUID()}`;
  const passwordHash = hashPasswordArgon2id(input.password);
  const role: UserRole = input.role ?? 'USER';

  db.prepare(`
    INSERT INTO users (id, name, email, password_hash, role, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?);
  `).run(id, input.name.trim(), normalizedEmail, passwordHash, role, now, now);

  const epoch = new Date(0).toISOString();

  db.prepare(`
    INSERT OR IGNORE INTO user_settings (user_id, language, theme, font_size, quran_font_size, updated_at)
    VALUES (?, 'ar', 'dark', 16, 26, ?);
  `).run(id, epoch);

  db.prepare(`
    INSERT OR IGNORE INTO user_progress (user_id, updated_at)
    VALUES (?, ?);
  `).run(id, epoch);

  const user: AuthUserDTO = {
    id,
    name: input.name.trim(),
    email: normalizedEmail,
    role,
    createdAt: now,
  };

  return issueTokenPair(user);
}

export function loginUser(input: { email: string; password: string }): AuthResponseDTO {
  const db = getServerDb();
  const normalizedEmail = input.email.trim().toLowerCase();
  const row = db
    .prepare('SELECT * FROM users WHERE email = ?;')
    .get(normalizedEmail) as RawUserRow | undefined;

  if (!row || !verifyPasswordArgon2id(input.password, row.password_hash)) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
  }

  return issueTokenPair(mapUser(row));
}

/**
 * Rotates a refresh token: revokes the presented token and issues a fresh access+refresh pair.
 * If an already-revoked token is replayed, revokes the entire token family to protect the account.
 */
export function refreshUserSession(refreshToken: string): AuthResponseDTO {
  const db = getServerDb();
  const tokenHash = hashOpaqueToken(refreshToken);
  const existing = db
    .prepare('SELECT * FROM refresh_tokens WHERE token_hash = ?;')
    .get(tokenHash) as RawRefreshRow | undefined;

  if (!existing) {
    throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token is invalid.');
  }

  const nowIso = new Date().toISOString();

  // Reuse detection: if already revoked, invalidate the entire session family immediately
  if (existing.revoked_at) {
    db.prepare(
      'UPDATE refresh_tokens SET revoked_at = COALESCE(revoked_at, ?) WHERE family_id = ?;',
    ).run(nowIso, existing.family_id);
    throw new AppError(
      401,
      'REFRESH_TOKEN_REUSE_DETECTED',
      'Refresh token reuse detected. Session family revoked for security.',
    );
  }

  if (new Date(existing.expires_at).getTime() <= Date.now()) {
    db.prepare('UPDATE refresh_tokens SET revoked_at = ? WHERE id = ?;').run(nowIso, existing.id);
    throw new AppError(401, 'REFRESH_TOKEN_EXPIRED', 'Refresh token has expired.');
  }

  const userRow = db
    .prepare('SELECT * FROM users WHERE id = ?;')
    .get(existing.user_id) as RawUserRow | undefined;

  if (!userRow) {
    throw new AppError(401, 'USER_NOT_FOUND', 'Associated user account no longer exists.');
  }

  const user = mapUser(userRow);
  const rotated = issueTokenPair(user, existing.family_id);

  const newRow = db
    .prepare('SELECT id FROM refresh_tokens WHERE token_hash = ?;')
    .get(hashOpaqueToken(rotated.tokens.refreshToken)) as { id: string } | undefined;

  db.prepare(
    'UPDATE refresh_tokens SET revoked_at = ?, replaced_by_id = ? WHERE id = ?;',
  ).run(nowIso, newRow?.id ?? null, existing.id);

  return rotated;
}

export function logoutUserSession(refreshToken: string): { revoked: boolean } {
  const db = getServerDb();
  const tokenHash = hashOpaqueToken(refreshToken);
  const nowIso = new Date().toISOString();
  const result = db
    .prepare('UPDATE refresh_tokens SET revoked_at = COALESCE(revoked_at, ?) WHERE token_hash = ?;')
    .run(nowIso, tokenHash);

  return { revoked: Number(result.changes) > 0 };
}

export function getUserProfileById(userId: string): AuthUserDTO {
  const db = getServerDb();
  const row = db
    .prepare('SELECT * FROM users WHERE id = ?;')
    .get(userId) as RawUserRow | undefined;

  if (!row) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User account not found.');
  }
  return mapUser(row);
}

/**
 * Optionally seeds an initial SUPER_ADMIN account strictly from backend environment variables.
 * Never hardcodes credentials in source code.
 */
export function ensureBootstrapAdminFromEnv(): void {
  if (!env.ADMIN_BOOTSTRAP_EMAIL || !env.ADMIN_BOOTSTRAP_PASSWORD) return;
  if (env.ADMIN_BOOTSTRAP_PASSWORD.length < 8) return;

  const db = getServerDb();
  const email = env.ADMIN_BOOTSTRAP_EMAIL.trim().toLowerCase();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?;').get(email);
  if (existing) return;

  registerUser({
    name: env.ADMIN_BOOTSTRAP_NAME,
    email,
    password: env.ADMIN_BOOTSTRAP_PASSWORD,
    role: 'SUPER_ADMIN',
  });
}
