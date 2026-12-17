import type {
  ContentProvenance,
  QuranApiStatusDTO,
  QuranFoundationEnvironment,
  QuranScopeMode,
} from '@wird/shared-types';
import { env } from '../../config/env';

export interface QuranFoundationRuntimeConfig {
  environment: QuranFoundationEnvironment;
  scopeMode: QuranScopeMode;
  authBaseUrl: string;
  apiBaseUrl: string;
  contentApiBaseUrl: string;
  clientId: string;
  clientSecret: string;
  scopes: string[];
  searchEnabled: boolean;
  configured: boolean;
}

export const QURAN_FOUNDATION_URLS: Record<
  QuranFoundationEnvironment,
  { authBaseUrl: string; apiBaseUrl: string; contentApiBaseUrl: string }
> = {
  prelive: {
    authBaseUrl: 'https://prelive-oauth2.quran.foundation',
    apiBaseUrl: 'https://apis-prelive.quran.foundation',
    contentApiBaseUrl: 'https://apis-prelive.quran.foundation/content/api/v4',
  },
  production: {
    authBaseUrl: 'https://oauth2.quran.foundation',
    apiBaseUrl: 'https://apis.quran.foundation',
    contentApiBaseUrl: 'https://apis.quran.foundation/content/api/v4',
  },
};

export const QURAN_FOUNDATION_ATTRIBUTION =
  'Quranic text and metadata provided via Quran Foundation Official Content APIs (https://quran.foundation/).';

export const QURAN_FOUNDATION_LICENSE =
  'Subject to Quran Foundation API Terms & Content Sync Policy (https://api-docs.quran.com/).';

export function resolveQuranFoundationConfig(
  overrides?: Partial<QuranFoundationRuntimeConfig>,
): QuranFoundationRuntimeConfig {
  const environment: QuranFoundationEnvironment =
    overrides?.environment ?? env.QURAN_FOUNDATION_ENV;
  const scopeMode: QuranScopeMode =
    overrides?.scopeMode ?? env.QURAN_FOUNDATION_SCOPE_MODE;
  const urls = QURAN_FOUNDATION_URLS[environment];

  const clientId = (
    overrides?.clientId ??
    (environment === 'production'
      ? env.QURAN_FOUNDATION_PROD_CLIENT_ID || env.QURAN_FOUNDATION_CLIENT_ID
      : env.QURAN_FOUNDATION_PRELIVE_CLIENT_ID || env.QURAN_FOUNDATION_CLIENT_ID) ??
    ''
  ).trim();

  const clientSecret = (
    overrides?.clientSecret ??
    (environment === 'production'
      ? env.QURAN_FOUNDATION_PROD_CLIENT_SECRET || env.QURAN_FOUNDATION_CLIENT_SECRET
      : env.QURAN_FOUNDATION_PRELIVE_CLIENT_SECRET || env.QURAN_FOUNDATION_CLIENT_SECRET) ??
    ''
  ).trim();

  const searchEnabled = overrides?.searchEnabled ?? env.QURAN_FOUNDATION_ENABLE_SEARCH_SCOPE;

  const scopes = (() => {
    if (overrides?.scopes && overrides.scopes.length > 0) {
      return overrides.scopes;
    }
    if (env.QURAN_FOUNDATION_SCOPES && env.QURAN_FOUNDATION_SCOPES.trim().length > 0) {
      return env.QURAN_FOUNDATION_SCOPES.trim().split(/\s+/);
    }
    if (scopeMode === 'legacy') {
      return ['content'];
    }
    const granular = [
      'content.quran.read',
      'content.translations.read',
      'content.tafsirs.read',
    ];
    if (searchEnabled) {
      granular.push('content.search.read');
    }
    return granular;
  })();

  return {
    environment,
    scopeMode,
    authBaseUrl: overrides?.authBaseUrl ?? urls.authBaseUrl,
    apiBaseUrl: overrides?.apiBaseUrl ?? urls.apiBaseUrl,
    contentApiBaseUrl: overrides?.contentApiBaseUrl ?? urls.contentApiBaseUrl,
    clientId,
    clientSecret,
    scopes,
    searchEnabled:
      searchEnabled || scopes.includes('content') || scopes.includes('content.search.read'),
    configured: Boolean(clientId && clientSecret),
  };
}

export function buildQuranFoundationProvenance(
  config: QuranFoundationRuntimeConfig,
  options?: { editionScript?: string; language?: string },
): ContentProvenance {
  return {
    sourceId: `quran-foundation:${config.environment}:v4`,
    sourceName: 'Quran Foundation Content API v4',
    sourceUrl: 'https://api-docs.quran.com/',
    environment: config.environment,
    contentVersion: 'v4',
    editionScript: options?.editionScript ?? 'uthmani',
    language: options?.language ?? 'ar',
    verificationStatus: 'VERIFIED',
    license: QURAN_FOUNDATION_LICENSE,
    attribution: QURAN_FOUNDATION_ATTRIBUTION,
    importedAt: new Date().toISOString(),
  };
}

export function getPublicQuranStatus(
  config: QuranFoundationRuntimeConfig = resolveQuranFoundationConfig(),
): QuranApiStatusDTO {
  const requiredEnvVars =
    config.environment === 'production'
      ? ['QURAN_FOUNDATION_PROD_CLIENT_ID', 'QURAN_FOUNDATION_PROD_CLIENT_SECRET']
      : ['QURAN_FOUNDATION_PRELIVE_CLIENT_ID', 'QURAN_FOUNDATION_PRELIVE_CLIENT_SECRET'];

  return {
    configured: config.configured,
    environment: config.environment,
    scopeMode: config.scopeMode,
    requestedScopes: config.scopes,
    authBaseUrl: config.authBaseUrl,
    apiBaseUrl: config.apiBaseUrl,
    preliveSurahLimitNote:
      config.environment === 'prelive'
        ? 'Pre-live environment is limited to Surahs 1 and 2 by Quran Foundation.'
        : null,
    searchAvailable: config.configured && config.searchEnabled,
    requiredEnvVars,
    attribution: QURAN_FOUNDATION_ATTRIBUTION,
  };
}
