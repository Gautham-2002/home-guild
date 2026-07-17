import React from 'react';
import { useRouter } from 'expo-router';
import { PhoneEntryScreen } from '@kaamwala/ui';
import { useSendOtp } from '@kaamwala/api-client';

export default function PhoneScreen() {
  const router = useRouter();
  const { mutate: sendOtp, isPending } = useSendOtp();

  return (
    <PhoneEntryScreen
      appName="KaamWala Worker"
      isPending={isPending}
      sendOtp={(phone, callbacks) =>
        sendOtp(
          { phone },
          {
            onSuccess: () => callbacks.onSuccess(),
            onError: (err) => callbacks.onError(err instanceof Error ? err : new Error(String(err))),
          },
        )
      }
      onOtpSent={(phone) =>
        router.push({ pathname: '/(auth)/otp', params: { phone } })
      }
    />
  );
}
