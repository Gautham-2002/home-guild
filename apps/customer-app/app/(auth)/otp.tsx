import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { OTPScreen } from '@kaamwala/ui';
import { useSendOtp, useVerifyOtp, useSocketStore } from '@kaamwala/api-client';
import type { UserDto } from '@kaamwala/shared-types';
import { UserRole } from '@kaamwala/shared-types';

export default function OtpScreen() {
  const router = useRouter();
  const { phone } = useLocalSearchParams<{ phone: string }>();
  const { mutate: verifyOtp, isPending: isVerifying } = useVerifyOtp();
  const { mutate: sendOtp, isPending: isResending } = useSendOtp();
  const connectSocket = useSocketStore((s) => s.connect);

  const handleVerified = (user: UserDto, accessToken: string) => {
    // Open persistent Socket.IO connection
    connectSocket(accessToken);

    if (user.role !== UserRole.CUSTOMER) {
      // This is the customer app — wrong role
      router.replace('/(auth)');
      return;
    }

    // Navigate to main app
    router.replace('/(tabs)');
  };

  return (
    <OTPScreen
      phone={phone ?? ''}
      isVerifying={isVerifying}
      isResending={isResending}
      onVerified={handleVerified}
      onBack={() => router.back()}
      verifyOtp={(params, callbacks) =>
        verifyOtp(params, {
          onSuccess: (data) =>
            callbacks.onSuccess({
              user: data.user,
              access_token: data.access_token,
              refresh_token: data.refresh_token,
            }),
          onError: (err) =>
            callbacks.onError(err instanceof Error ? err : new Error(String(err))),
        })
      }
      resendOtp={(p, callbacks) =>
        sendOtp(
          { phone: p },
          {
            onSuccess: () => callbacks.onSuccess(),
            onError: (err) => callbacks.onError(err instanceof Error ? err : new Error(String(err))),
          },
        )
      }
    />
  );
}
