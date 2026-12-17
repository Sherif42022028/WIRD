import { createApiClient } from '@wird/api-client';
import type { AuthUserDTO } from '@wird/shared-types';

const ACCESS_KEY = 'wird_admin_access_token';
const REFRESH_KEY = 'wird_admin_refresh_token';
const USER_KEY = 'wird_admin_user';

const API_BASE_URL =
  (import.meta as unknown as { env?: Record<string, string | undefined> }).env
    ?.VITE_API_BASE_URL ?? 'http://localhost:4000/api/v1';

export function getStoredAdminSession(): {
  accessToken: string | null;
  refreshToken: string | null;
  user: AuthUserDTO | null;
} {
  try {
    const accessToken = sessionStorage.getItem(ACCESS_KEY);
    const refreshToken = sessionStorage.getItem(REFRESH_KEY);
    const rawUser = sessionStorage.getItem(USER_KEY);
    const user = rawUser ? (JSON.parse(rawUser) as AuthUserDTO) : null;
    return { accessToken, refreshToken, user };
  } catch {
    return { accessToken: null, refreshToken: null, user: null };
  }
}

export function saveAdminSession(
  accessToken: string,
  refreshToken: string,
  user: AuthUserDTO,
): void {
  sessionStorage.setItem(ACCESS_KEY, accessToken);
  sessionStorage.setItem(REFRESH_KEY, refreshToken);
  sessionStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAdminSession(): void {
  sessionStorage.removeItem(ACCESS_KEY);
  sessionStorage.removeItem(REFRESH_KEY);
  sessionStorage.removeItem(USER_KEY);
}

export const adminApi = createApiClient({
  baseUrl: API_BASE_URL,
  getAccessToken: () => getStoredAdminSession().accessToken,
});
