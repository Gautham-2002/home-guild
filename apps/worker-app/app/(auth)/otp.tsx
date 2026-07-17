import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { OTPScreen } from '@kaamwala/ui';
import { useSendOtp, useVerifyOtp, useSocketStore, StorageKeys, storage } from '@kaamwala/api-client';
import type { UserDto } from '@kaamwala/shared-types';
import { UserRole } from '@kaamwala/shared-types';

export default function OtpScreen() {
  const router = useRouter();
  const { phone } = useLocalSearchParams<{ phone: string }>();
  const { mutate: verifyOtp, isPending: isVerifying } = useVerifyOtp();
  const { mutate: sendOtp, isPending: isResending } = useSendOtp();
  const connectSocket = useSocketStore((s) => s.connect);

  const handleVerified = (user: UserDto, accessToken: string) => {
    connectSocket(accessToken);

    if (user.role !== UserRole.WORKER) {
      // Wrong role — this is the worker app
      router.replace('/(auth)');
      return;
    }

    // Check if worker has completed onboarding
    const onboardingStep = storage.getNumber(StorageKeys.ONBOARDING_STEP) ?? 0;
    if (onboardingStep < 7) {
      // Redirect to onboarding, resuming from last completed step
      router.replace(`/(onboarding)/step${onboardingStep + 1}-profile` as never);
    } else {
      router.replace('/(tabs)');
    }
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
