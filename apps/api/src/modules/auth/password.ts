import crypto from 'node:crypto';

const ARGON2_MEMORY_KIB = 65536; // 64 MiB (OWASP recommended)
const ARGON2_PASSES = 3;
const ARGON2_PARALLELISM = 1;
const ARGON2_TAG_LENGTH = 32;

interface Argon2SyncParams {
  message: string | Buffer;
  nonce: Buffer;
  memory: number;
  passes: number;
  parallelism: number;
  tagLength: number;
}

type NodeCryptoWithArgon2 = typeof crypto & {
  argon2Sync: (algorithm: 'argon2id', params: Argon2SyncParams) => Buffer;
};

const cryptoWithArgon2 = crypto as NodeCryptoWithArgon2;

/**
 * Hashes a plaintext password using native Node.js 24 RFC 9106 Argon2id.
 * Encoded in standard PHC format: $argon2id$v=19$m=65536,t=3,p=1$<salt>$<hash>
 */
export function hashPasswordArgon2id(password: string): string {
  const salt = crypto.randomBytes(16);
  const derived = cryptoWithArgon2.argon2Sync('argon2id', {
    message: password,
    nonce: salt,
    memory: ARGON2_MEMORY_KIB,
    passes: ARGON2_PASSES,
    parallelism: ARGON2_PARALLELISM,
    tagLength: ARGON2_TAG_LENGTH,
  });

  return `$argon2id$v=19$m=${ARGON2_MEMORY_KIB},t=${ARGON2_PASSES},p=${ARGON2_PARALLELISM}$${salt.toString('base64url')}$${derived.toString('base64url')}`;
}

/**
 * Verifies a plaintext password against a PHC Argon2id hash using constant-time comparison.
 */
export function verifyPasswordArgon2id(password: string, storedHash: string): boolean {
  const parts = storedHash.split('$');
  if (parts.length !== 6 || parts[1] !== 'argon2id') {
    return false;
  }

  const paramPart = parts[3] ?? '';
  const saltB64 = parts[4] ?? '';
  const hashB64 = parts[5] ?? '';

  const mMatch = /m=(\d+)/.exec(paramPart);
  const tMatch = /t=(\d+)/.exec(paramPart);
  const pMatch = /p=(\d+)/.exec(paramPart);
  if (!mMatch || !tMatch || !pMatch) return false;

  const memory = Number(mMatch[1]);
  const passes = Number(tMatch[1]);
  const parallelism = Number(pMatch[1]);

  const salt = Buffer.from(saltB64, 'base64url');
  const expected = Buffer.from(hashB64, 'base64url');

  const derived = cryptoWithArgon2.argon2Sync('argon2id', {
    message: password,
    nonce: salt,
    memory,
    passes,
    parallelism,
    tagLength: expected.length,
  });

  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

/**
 * SHA-256 hash for opaque refresh tokens stored in database (never stored plaintext).
 */
export function hashOpaqueToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function generateOpaqueToken(): string {
  return crypto.randomBytes(48).toString('base64url');
}
