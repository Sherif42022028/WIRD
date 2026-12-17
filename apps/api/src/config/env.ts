import path from 'node:path';
import dotenv from 'dotenv';
import { z } from 'zod';

// Load workspace root .env if present (never committed)
dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });
dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  API_PREFIX: z.string().default('/api/v1'),
  CORS_ORIGINS: z.string().default('http://localhost:5173,http://localhost:8081'),
  DATABASE_URL: z.string().optional(),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().min(1000).default(15 * 60 * 1000),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().min(1).default(120),

  // Authentication & Security (Backend Only)
  JWT_ACCESS_SECRET: z
    .string()
    .min(16)
    .default('wird-dev-only-access-secret-replace-in-production-64chars-0001'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(16)
    .default('wird-dev-only-refresh-secret-replace-in-production-64chars-0002'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('30d'),

  // Optional initial SUPER_ADMIN bootstrap via environment variables
  ADMIN_BOOTSTRAP_EMAIL: z.string().optional(),
  ADMIN_BOOTSTRAP_PASSWORD: z.string().optional(),
  ADMIN_BOOTSTRAP_NAME: z.string().default('WIRD Super Admin'),

  // Server SQLite persistence path (used when PostgreSQL DATABASE_URL is not configured)
  SERVER_SQLITE_PATH: z.string().optional(),

  // Quran Foundation (Backend Only — Separate Pre-live & Production)
  QURAN_FOUNDATION_ENV: z.enum(['prelive', 'production']).default('prelive'),
  QURAN_FOUNDATION_SCOPE_MODE: z.enum(['granular', 'legacy']).default('granular'),
  QURAN_FOUNDATION_SCOPES: z.string().optional(),
  QURAN_FOUNDATION_ENABLE_SEARCH_SCOPE: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),

  QURAN_FOUNDATION_PRELIVE_CLIENT_ID: z.string().optional(),
  QURAN_FOUNDATION_PRELIVE_CLIENT_SECRET: z.string().optional(),
  QURAN_FOUNDATION_PROD_CLIENT_ID: z.string().optional(),
  QURAN_FOUNDATION_PROD_CLIENT_SECRET: z.string().optional(),

  // Backward-compatible fallback keys
  QURAN_FOUNDATION_CLIENT_ID: z.string().optional(),
  QURAN_FOUNDATION_CLIENT_SECRET: z.string().optional(),
});

export type AppEnv = z.infer<typeof envSchema>;

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('[wird/api] Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  throw new Error('Invalid environment configuration');
}

export const env: AppEnv = parsed.data;

export function getAllowedOrigins(): string[] {
  return env.CORS_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}
