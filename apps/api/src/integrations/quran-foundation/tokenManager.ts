import { AppError } from '../../middleware/errorHandler';
import type { QuranFoundationRuntimeConfig } from './config';

interface CachedToken {
  accessToken: string;
  expiresAtMs: number;
}

interface OAuthTokenResponse {
  access_token?: string;
  expires_in?: number;
  token_type?: string;
  scope?: string;
  error?: string;
  error_description?: string;
}

export interface TokenManagerOptions {
  fetchFn?: typeof fetch;
  now?: () => number;
  refreshBufferMs?: number;
  timeoutMs?: number;
}

/**
 * OAuth2 Client Credentials Token Manager for Quran Foundation APIs.
 * - Caches access tokens in memory until shortly before expiry (default 60s buffer).
 * - Deduplicates concurrent token requests (single-flight lock).
 * - Supports explicit invalidation to allow a single safe retry on 401.
 * - NEVER logs access tokens or client secrets.
 */
export class QuranFoundationTokenManager {
  private readonly config: QuranFoundationRuntimeConfig;
  private readonly fetchFn: typeof fetch;
  private readonly now: () => number;
  private readonly refreshBufferMs: number;
  private readonly timeoutMs: number;

  private cache: CachedToken | null = null;
  private inFlight: Promise<string> | null = null;

  constructor(config: QuranFoundationRuntimeConfig, options: TokenManagerOptions = {}) {
    this.config = config;
    this.fetchFn = options.fetchFn ?? fetch;
    this.now = options.now ?? (() => Date.now());
    this.refreshBufferMs = options.refreshBufferMs ?? 60_000;
    this.timeoutMs = options.timeoutMs ?? 10_000;
  }

  public isConfigured(): boolean {
    return this.config.configured;
  }

  public invalidate(): void {
    this.cache = null;
  }

  public async getAccessToken(forceRefresh = false): Promise<string> {
    if (!this.config.configured) {
      throw new AppError(
        503,
        'QURAN_FOUNDATION_NOT_CONFIGURED',
        `Quran Foundation API credentials are not configured for environment "${this.config.environment}". Configure them in backend .env (never in mobile builds).`,
        {
          environment: this.config.environment,
          requiredEnvVars:
            this.config.environment === 'production'
              ? ['QURAN_FOUNDATION_PROD_CLIENT_ID', 'QURAN_FOUNDATION_PROD_CLIENT_SECRET']
              : ['QURAN_FOUNDATION_PRELIVE_CLIENT_ID', 'QURAN_FOUNDATION_PRELIVE_CLIENT_SECRET'],
        },
      );
    }

    if (!forceRefresh && this.cache && this.now() < this.cache.expiresAtMs - this.refreshBufferMs) {
      return this.cache.accessToken;
    }

    if (this.inFlight) {
      return this.inFlight;
    }

    this.inFlight = this.requestFreshToken().finally(() => {
      this.inFlight = null;
    });

    return this.inFlight;
  }

  private async requestFreshToken(): Promise<string> {
    const tokenUrl = `${this.config.authBaseUrl.replace(/\/+$/, '')}/oauth2/token`;
    const body = new URLSearchParams({
      grant_type: 'client_credentials',
      scope: this.config.scopes.join(' '),
    });

    const basicAuth = Buffer.from(
      `${this.config.clientId}:${this.config.clientSecret}`,
      'utf8',
    ).toString('base64');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await this.fetchFn(tokenUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json',
          Authorization: `Basic ${basicAuth}`,
        },
        body: body.toString(),
        signal: controller.signal,
      });

      const payload = (await response.json().catch(() => ({}))) as OAuthTokenResponse;

      if (!response.ok || !payload.access_token) {
        const statusCode = response.status === 401 || response.status === 403 ? 502 : 503;
        throw new AppError(
          statusCode,
          'QURAN_AUTH_FAILED',
          `Failed to obtain Quran Foundation OAuth2 access token (HTTP ${response.status}). Verify client credentials and requested scopes.`,
          {
            environment: this.config.environment,
            oauthError: payload.error ?? 'token_exchange_failed',
          },
        );
      }

      const expiresInSec =
        typeof payload.expires_in === 'number' && payload.expires_in > 0
          ? payload.expires_in
          : 3600;

      this.cache = {
        accessToken: payload.access_token,
        expiresAtMs: this.now() + expiresInSec * 1000,
      };

      return payload.access_token;
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError(
        503,
        'QURAN_AUTH_NETWORK_ERROR',
        'Unable to reach Quran Foundation OAuth2 authorization server.',
      );
    } finally {
      clearTimeout(timer);
    }
  }
}
