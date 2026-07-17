import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Pressable,
} from 'react-native';
import type { UserDto } from '@kaamwala/shared-types';

import { OTPInput } from '../components/OTPInput';
import { Button } from '../components/Button';
import { theme } from '../tokens/theme';

const RESEND_COUNTDOWN_SECONDS = 60;

interface OTPScreenProps {
  phone: string;
  onVerified: (user: UserDto, accessToken: string, refreshToken: string) => void;
  onBack: () => void;
  /** Injected mutations — keeps screen decoupled from API client */
  verifyOtp: (
    params: { phone: string; otp: string },
    callbacks: {
      onSuccess: (data: { user: UserDto; access_token: string; refresh_token: string }) => void;
      onError: (err: Error) => void;
    },
  ) => void;
  resendOtp: (
    phone: string,
    callbacks: { onSuccess: () => void; onError: (err: Error) => void },
  ) => void;
  isVerifying: boolean;
  isResending: boolean;
}

export function OTPScreen({
  phone,
  onVerified,
  onBack,
  verifyOtp,
  resendOtp,
  isVerifying,
  isResending,
}: OTPScreenProps) {
  const [otp, setOtp] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(RESEND_COUNTDOWN_SECONDS);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Start countdown on mount
  useEffect(() => {
    startCountdown();
    return () => stopCountdown();
  }, []);

  // Auto-submit when 6 digits entered
  useEffect(() => {
    if (otp.length === 6) {
      handleVerify(otp);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otp]);

  const startCountdown = () => {
    setCountdown(RESEND_COUNTDOWN_SECONDS);
    timerRef.current = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          stopCountdown();
          return 0;
        }
        return c - 1;
      });
    }, 1000);
  };

  const stopCountdown = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const handleVerify = (code: string) => {
    setError(null);
    verifyOtp(
      { phone, otp: code },
      {
        onSuccess: (data) => onVerified(data.user, data.access_token, data.refresh_token),
        onError: () => {
          setError('Invalid OTP. Please check and try again.');
          setOtp('');
        },
      },
    );
  };

  const handleResend = () => {
    setOtp('');
    setError(null);
    resendOtp(phone, {
      onSuccess: startCountdown,
      onError: (err) => setError(err.message ?? 'Failed to resend. Please try again.'),
    });
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.container}>
        {/* Back button */}
        <Pressable onPress={onBack} style={styles.backButton} hitSlop={12}>
          <Text style={styles.backButtonText}>← Back</Text>
        </Pressable>

        <Text style={styles.title}>Verification code</Text>
        <Text style={styles.subtitle}>
          Enter the 6-digit code sent to{'\n'}
          <Text style={styles.phoneHighlight}>{phone}</Text>
        </Text>

        <OTPInput
          value={otp}
          onChange={setOtp}
          length={6}
          error={!!error}
          disabled={isVerifying}
        />

        {error && <Text style={styles.errorText}>{error}</Text>}
        {isVerifying && <Text style={styles.verifyingText}>Verifying...</Text>}

        {/* Resend controls */}
        <View style={styles.resendRow}>
          {countdown > 0 ? (
            <Text style={styles.timerText}>Resend code in {countdown}s</Text>
          ) : (
            <Button
              label={isResending ? 'Sending...' : 'Resend OTP'}
              onPress={handleResend}
              variant="ghost"
              size="sm"
              loading={isResending}
            />
          )}
        </View>

        {/* Manual submit button (in case auto-submit doesn't fire) */}
        <Button
          label="Verify"
          onPress={() => handleVerify(otp)}
          loading={isVerifying}
          disabled={otp.length < 6}
          fullWidth
          style={{ marginTop: theme.spacing.lg }}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: theme.spacing.lg,
    paddingTop: theme.spacing.xxl,
    gap: theme.spacing.md,
  },
  backButton: {
    alignSelf: 'flex-start',
    marginBottom: theme.spacing.sm,
  },
  backButtonText: {
    fontSize: theme.typography.sizes.base,
    color: theme.colors.primary,
    fontWeight: theme.typography.weights.medium,
  },
  title: {
    fontSize: theme.typography.sizes['2xl'],
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.text.primary,
  },
  subtitle: {
    fontSize: theme.typography.sizes.base,
    color: theme.colors.text.secondary,
    lineHeight: theme.typography.sizes.base * theme.typography.lineHeights.normal,
    marginBottom: theme.spacing.md,
  },
  phoneHighlight: {
    color: theme.colors.text.primary,
    fontWeight: theme.typography.weights.semibold,
  },
  errorText: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.error,
    textAlign: 'center',
  },
  verifyingText: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.secondary,
    textAlign: 'center',
  },
  resendRow: {
    alignItems: 'center',
    marginTop: theme.spacing.md,
  },
  timerText: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.secondary,
  },
});
