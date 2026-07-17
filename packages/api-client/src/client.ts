import type { AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import axios from 'axios';
import type { ApiResponse, AuthTokensDto } from '@kaamwala/shared-types';

import { getAccessToken, getRefreshToken, setTokens, clearTokens } from './storage';
import { navigateToAuth } from './navigation';

/**
 * Base URL selection:
 *
 *  DEV  → Prism mock server (http://10.0.2.2:4010/v1 on Android emulator)
 *          (10.0.2.2 maps to localhost on the host machine from within an AVD)
 *  PROD → real API from EXPO_PUBLIC_API_URL env var
 *
 * Override per-module as endpoints go live on staging:
 *   const response = await stagingClient.get('/workers/jobs');
 */
const PRISM_URL_IOS     = 'http://localhost:4010/v1';
const PRISM_URL_ANDROID = 'http://10.0.2.2:4010/v1';

function getBaseUrl(): string {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return `${process.env.EXPO_PUBLIC_API_URL}/v1`;
  }
  // Determine platform at runtime — Platform is a RN global
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { Platform } = require('react-native') as typeof import('react-native');
  return Platform.OS === 'android' ? PRISM_URL_ANDROID : PRISM_URL_IOS;
}

let isRefreshing = false;
let refreshSubscribers: Array<(token: string) => void> = [];

function subscribeTokenRefresh(cb: (token: string) => void) {
  refreshSubscribers.push(cb);
}

function onRefreshed(token: string) {
  refreshSubscribers.forEach((cb) => cb(token));
  refreshSubscribers = [];
}

export function createApiClient(): AxiosInstance {
  const client = axios.create({
    baseURL: getBaseUrl(),
    timeout: 10_000,
    headers: { 'Content-Type': 'application/json' },
  });

  // ── Request interceptor: attach JWT ───────────────────────────────────────
  client.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    const token = getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  // ── Response interceptor: 401 → refresh → retry ───────────────────────────
  client.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

      if (error.response?.status !== 401 || originalRequest._retry) {
        return Promise.reject(error);
      }

      const refreshToken = getRefreshToken();
      if (!refreshToken) {
        clearTokens();
        navigateToAuth();
        return Promise.reject(error);
      }

      // Prevent multiple simultaneous refresh calls
      if (isRefreshing) {
        return new Promise<string>((resolve) => {
          subscribeTokenRefresh(resolve);
        }).then((newToken) => {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return client(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const { data } = await axios.post<ApiResponse<AuthTokensDto>>(
          `${getBaseUrl()}/auth/refresh`,
          { refresh_token: refreshToken },
        );

        const newAccessToken = data.data!.access_token;
        const newRefreshToken = data.data!.refresh_token;

        setTokens(newAccessToken, newRefreshToken);
        onRefreshed(newAccessToken);

        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return client(originalRequest);
      } catch {
        clearTokens();
        navigateToAuth();
        return Promise.reject(error);
      } finally {
        isRefreshing = false;
      }
    },
  );

  return client;
}

/** Singleton API client — import this in hooks and screens */
export const apiClient = createApiClient();
