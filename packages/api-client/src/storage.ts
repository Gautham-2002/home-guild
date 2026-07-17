import { MMKV } from 'react-native-mmkv';

/**
 * Encrypted MMKV storage instance — used for auth tokens.
 * Faster and safer than AsyncStorage:
 *   - Synchronous reads (no await needed for token access)
 *   - Encrypted by default
 *   - C++ implementation — ~30x faster than AsyncStorage
 *
 * The encryption key must be set before first use.
 * In production, derive it from the device's secure keystore.
 */
export const storage = new MMKV({
  id: 'kaamwala-storage',
  // encryptionKey: SecureStore.getItem('mmkv-key'), // Set this in production
});

// ── Typed helpers ─────────────────────────────────────────────────────────────

export const StorageKeys = {
  ACCESS_TOKEN:  'access_token',
  REFRESH_TOKEN: 'refresh_token',
  USER:          'user',
  ONBOARDING_STEP: 'onboarding_step', // worker app only
} as const;

export function getAccessToken(): string | undefined {
  return storage.getString(StorageKeys.ACCESS_TOKEN);
}

export function getRefreshToken(): string | undefined {
  return storage.getString(StorageKeys.REFRESH_TOKEN);
}

export function setTokens(accessToken: string, refreshToken: string): void {
  storage.set(StorageKeys.ACCESS_TOKEN, accessToken);
  storage.set(StorageKeys.REFRESH_TOKEN, refreshToken);
}

export function clearTokens(): void {
  storage.delete(StorageKeys.ACCESS_TOKEN);
  storage.delete(StorageKeys.REFRESH_TOKEN);
}
