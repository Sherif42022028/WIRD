import { AppError } from '../../middleware/errorHandler';
import type { QuranFoundationRuntimeConfig } from './config';
import { QuranFoundationTokenManager } from './tokenManager';

export interface QuranHttpClientOptions {
  fetchFn?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  maxTransientRetries?: number;
  baseRetryDelayMs?: number;
  timeoutMs?: number;
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Typed HTTP client for Quran Foundation Content API v4.
 * - Attaches required `x-client-id` and `x-auth-token` headers.
 * - Retries once on 401 after invalidating the cached OAuth token.
 * - Applies bounded retries for 429 and 5xx transient failures.
 * - Surfaces 403 scope/permission denials clearly without fabricating fallback data.
 */
export class QuranFoundationHttpClient {
  public readonly config: QuranFoundationRuntimeConfig;
  private readonly tokenManager: QuranFoundationTokenManager;
  private readonly fetchFn: typeof fetch;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly maxTransientRetries: number;
  private readonly baseRetryDelayMs: number;
  private readonly timeoutMs: number;

  constructor(
    config: QuranFoundationRuntimeConfig,
    tokenManager: QuranFoundationTokenManager,
    options: QuranHttpClientOptions = {},
  ) {
    this.config = config;
    this.tokenManager = tokenManager;
    this.fetchFn = options.fetchFn ?? fetch;
    this.sleep = options.sleep ?? defaultSleep;
    this.maxTransientRetries = options.maxTransientRetries ?? 2;
    this.baseRetryDelayMs = options.baseRetryDelayMs ?? 300;
    this.timeoutMs = options.timeoutMs ?? 15_000;
  }

  public async get<T>(
    path: string,
    query?: Record<string, string | number | boolean | undefined>,
  ): Promise<T> {
    const url = this.buildUrl(path, query);
    return this.executeWithRetries<T>(url, false, 0);
  }

  private buildUrl(
    path: string,
    query?: Record<string, string | number | boolean | undefined>,
  ): string {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    const url = new URL(`${this.config.contentApiBaseUrl.replace(/\/+$/, '')}${normalizedPath}`);
    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined && value !== '') {
          url.searchParams.set(key, String(value));
        }
      }
    }
    return url.toString();
  }

  private async executeWithRetries<T>(
    url: string,
    hasRetriedAuth: boolean,
    transientAttempt: number,
  ): Promise<T> {
    const accessToken = await this.tokenManager.getAccessToken(hasRetriedAuth);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await this.fetchFn(url, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'x-client-id': this.config.clientId,
          'x-auth-token': accessToken,
        },
        signal: controller.signal,
      });

      // Handle expired/revoked access token: invalidate and retry ONCE
      if (response.status === 401) {
        if (!hasRetriedAuth) {
          this.tokenManager.invalidate();
          return this.executeWithRetries<T>(url, true, transientAttempt);
        }
        throw new AppError(
          502,
          'QURAN_API_UNAUTHORIZED',
          'Quran Foundation API rejected authentication after token refresh.',
        );
      }

      // Handle missing scope / permission denied
      if (response.status === 403) {
        throw new AppError(
          403,
          'QURAN_API_FORBIDDEN',
          'Quran Foundation API denied access (403). Your application credentials may lack the required granular scope for this endpoint.',
          {
            environment: this.config.environment,
            requestedScopes: this.config.scopes,
          },
        );
      }

      // Handle rate limits (429) and transient server errors (5xx) with bounded retry
      if (response.status === 429 || response.status >= 500) {
        if (transientAttempt < this.maxTransientRetries) {
          const retryAfterHeader = response.headers.get('retry-after');
          const parsedRetryAfterSec = retryAfterHeader ? Number(retryAfterHeader) : NaN;
          const backoffMs = Number.isFinite(parsedRetryAfterSec) && parsedRetryAfterSec > 0
            ? Math.min(parsedRetryAfterSec * 1000, 3000)
            : this.baseRetryDelayMs * Math.pow(2, transientAttempt);
          await this.sleep(backoffMs);
          return this.executeWithRetries<T>(url, hasRetriedAuth, transientAttempt + 1);
        }

        if (response.status === 429) {
          throw new AppError(
            429,
            'QURAN_API_RATE_LIMITED',
            'Quran Foundation API rate limit exceeded. Please retry shortly.',
          );
        }

        throw new AppError(
          502,
          'QURAN_API_UPSTREAM_ERROR',
          `Quran Foundation API returned upstream server error (HTTP ${response.status}).`,
        );
      }

      if (response.status === 404) {
        throw new AppError(
          404,
          'QURAN_RESOURCE_NOT_FOUND',
          'Requested Quran resource was not found on the upstream API.',
        );
      }

      if (!response.ok) {
        throw new AppError(
          502,
          'QURAN_API_ERROR',
          `Unexpected Quran Foundation API error (HTTP ${response.status}).`,
        );
      }

      return (await response.json()) as T;
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      if (transientAttempt < this.maxTransientRetries) {
        await this.sleep(this.baseRetryDelayMs * Math.pow(2, transientAttempt));
        return this.executeWithRetries<T>(url, hasRetriedAuth, transientAttempt + 1);
      }
      throw new AppError(
        503,
        'QURAN_API_NETWORK_ERROR',
        'Unable to reach Quran Foundation Content API.',
      );
    } finally {
      clearTimeout(timer);
    }
  }
}
