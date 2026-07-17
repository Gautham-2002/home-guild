import { useMutation } from '@tanstack/react-query';
import type {
  ApiResponse,
  AuthTokensDto,
  UserDto,
} from '@kaamwala/shared-types';

import { apiClient } from '../client';
import { setTokens, clearTokens } from '../storage';

// ── Send OTP ──────────────────────────────────────────────────────────────────

interface SendOtpParams {
  phone: string;
}

export function useSendOtp() {
  return useMutation({
    mutationFn: async ({ phone }: SendOtpParams) => {
      const { data } = await apiClient.post<ApiResponse<{ message: string }>>(
        '/auth/otp/send',
        { phone },
      );
      if (data.error) throw new Error(data.error.message);
      return data.data;
    },
  });
}

// ── Verify OTP ────────────────────────────────────────────────────────────────

interface VerifyOtpParams {
  phone: string;
  otp: string;
}

export function useVerifyOtp() {
  return useMutation({
    mutationFn: async ({ phone, otp }: VerifyOtpParams) => {
      const { data } = await apiClient.post<ApiResponse<AuthTokensDto>>(
        '/auth/otp/verify',
        { phone, otp },
      );
      if (data.error) throw new Error(data.error.message);
      if (!data.data) throw new Error('Invalid response from server');

      setTokens(data.data.access_token, data.data.refresh_token);
      return data.data;
    },
  });
}

// ── Logout ────────────────────────────────────────────────────────────────────

export function useLogout() {
  return useMutation({
    mutationFn: async () => {
      try {
        await apiClient.post('/auth/logout');
      } finally {
        // Always clear tokens locally even if server call fails
        clearTokens();
      }
    },
  });
}
