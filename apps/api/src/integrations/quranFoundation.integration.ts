import { getPublicQuranStatus } from './quran-foundation';

export interface QuranFoundationIntegrationStatus {
  configured: boolean;
  status: 'CONFIGURED' | 'AWAITING_CONFIGURATION';
  environment: 'prelive' | 'production';
  scopeMode: 'granular' | 'legacy';
  apiBaseUrl: string;
  authBaseUrl: string;
  preliveSurahLimitNote: string | null;
  requiredEnvVars: readonly string[];
}

export function getQuranFoundationIntegrationStatus(): QuranFoundationIntegrationStatus {
  const status = getPublicQuranStatus();
  return {
    configured: status.configured,
    status: status.configured ? 'CONFIGURED' : 'AWAITING_CONFIGURATION',
    environment: status.environment,
    scopeMode: status.scopeMode,
    apiBaseUrl: status.apiBaseUrl,
    authBaseUrl: status.authBaseUrl,
    preliveSurahLimitNote: status.preliveSurahLimitNote,
    requiredEnvVars: status.requiredEnvVars,
  };
}
