import { createApiClient } from '@wird/api-client';
import { getInMemoryAccessToken } from './secureTokenStorage';

const DEFAULT_ANDROID_API_URL = 'http://10.0.2.2:4000/api/v1';

const configuredUrl = process.env.EXPO_PUBLIC_API_BASE_URL?.trim();

/**
 * True only when a real remote backend URL is explicitly configured via env.
 * Prevents standalone Android APK builds from hanging 10 seconds against 10.0.2.2.
 */
export const isRemoteApiConfigured = Boolean(configuredUrl && configuredUrl.length > 0);

export const apiBaseUrl = configuredUrl || DEFAULT_ANDROID_API_URL;

export const apiClient = createApiClient({
  baseUrl: apiBaseUrl,
  timeoutMs: isRemoteApiConfigured ? 10000 : 2500,
  getAccessToken: () => getInMemoryAccessToken(),
});
