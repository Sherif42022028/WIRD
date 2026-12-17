import * as SecureStore from 'expo-secure-store';
import type { AuthUserDTO } from '@wird/shared-types';

const ACCESS_TOKEN_KEY = 'wird_auth_access_token';
const REFRESH_TOKEN_KEY = 'wird_auth_refresh_token';
const USER_PROFILE_KEY = 'wird_auth_user_profile';

let memoryAccessToken: string | null = null;

export function getInMemoryAccessToken(): string | null {
  return memoryAccessToken;
}

export async function saveSecureAuthSession(input: {
  accessToken: string;
  refreshToken: string;
  user: AuthUserDTO;
}): Promise<void> {
  memoryAccessToken = input.accessToken;
  await Promise.all([
    SecureStore.setItemAsync(ACCESS_TOKEN_KEY, input.accessToken),
    SecureStore.setItemAsync(REFRESH_TOKEN_KEY, input.refreshToken),
    SecureStore.setItemAsync(USER_PROFILE_KEY, JSON.stringify(input.user)),
  ]);
}

export async function loadSecureAuthSession(): Promise<{
  accessToken: string | null;
  refreshToken: string | null;
  user: AuthUserDTO | null;
}> {
  try {
    const [accessToken, refreshToken, rawUser] = await Promise.all([
      SecureStore.getItemAsync(ACCESS_TOKEN_KEY),
      SecureStore.getItemAsync(REFRESH_TOKEN_KEY),
      SecureStore.getItemAsync(USER_PROFILE_KEY),
    ]);
    memoryAccessToken = accessToken;
    const user = rawUser ? (JSON.parse(rawUser) as AuthUserDTO) : null;
    return { accessToken, refreshToken, user };
  } catch {
    memoryAccessToken = null;
    return { accessToken: null, refreshToken: null, user: null };
  }
}

export async function clearSecureAuthSession(): Promise<void> {
  memoryAccessToken = null;
  await Promise.all([
    SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY).catch(() => undefined),
    SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY).catch(() => undefined),
    SecureStore.deleteItemAsync(USER_PROFILE_KEY).catch(() => undefined),
  ]);
}
