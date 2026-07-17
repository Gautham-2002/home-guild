import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';

import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { theme } from '../tokens/theme';

interface PhoneEntryScreenProps {
  /**
   * Called when OTP has been sent successfully.
   * Navigate to OTP screen with this phone number.
   */
  onOtpSent: (phone: string) => void;
  /**
   * Injected mutation — keeps this screen decoupled from the API client package.
   * Pass `useSendOtp()` from the consuming app.
   */
  sendOtp: (phone: string, callbacks: { onSuccess: () => void; onError: (err: Error) => void }) => void;
  isPending: boolean;
  appName?: string;
}

export function PhoneEntryScreen({
  onOtpSent,
  sendOtp,
  isPending,
  appName = 'KaamWala',
}: PhoneEntryScreenProps) {
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);

  const isValid = /^\d{10}$/.test(phone);
  const formattedPhone = `+91${phone}`;

  const handleSend = () => {
    setError(null);
    sendOtp(formattedPhone, {
      onSuccess: () => onOtpSent(formattedPhone),
      onError: (err) => setError(err.message ?? 'Failed to send OTP. Please try again.'),
    });
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        {/* Logo area */}
        <View style={styles.logoArea}>
          <Text style={styles.logoText}>🔧</Text>
          <Text style={styles.appName}>{appName}</Text>
        </View>

        <Text style={styles.title}>Enter your phone number</Text>
        <Text style={styles.subtitle}>We'll send a verification code via SMS</Text>

        {/* Phone input with +91 prefix */}
        <View style={styles.phoneRow}>
          <View style={styles.prefixBox}>
            <Text style={styles.prefixText}>🇮🇳 +91</Text>
          </View>
          <Input
            value={phone}
            onChangeText={(text) => setPhone(text.replace(/\D/g, '').slice(0, 10))}
            placeholder="98765 43210"
            keyboardType="phone-pad"
            maxLength={10}
            autoFocus
            style={styles.phoneInput}
            error={error ?? undefined}
          />
        </View>

        {error && <Text style={styles.errorText}>{error}</Text>}

        <Button
          label="Send OTP"
          onPress={handleSend}
          loading={isPending}
          disabled={!isValid}
          fullWidth
          style={{ marginTop: theme.spacing.lg }}
        />

        <Text style={styles.legal}>
          By continuing, you agree to our{' '}
          <Text style={styles.legalLink}>Terms of Service</Text>
          {' '}and{' '}
          <Text style={styles.legalLink}>Privacy Policy</Text>
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: theme.spacing.lg,
    paddingTop: theme.spacing.xxl,
    gap: theme.spacing.sm,
  },
  logoArea: {
    alignItems: 'center',
    marginBottom: theme.spacing.xl,
  },
  logoText: {
    fontSize: 64,
  },
  appName: {
    fontSize: theme.typography.sizes['2xl'],
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.primary,
  },
  title: {
    fontSize: theme.typography.sizes.xl,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.text.primary,
  },
  subtitle: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.secondary,
    marginBottom: theme.spacing.md,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
  },
  prefixBox: {
    height: 48,
    paddingHorizontal: theme.spacing.md,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.background.secondary,
  },
  prefixText: {
    fontSize: theme.typography.sizes.base,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.text.primary,
  },
  phoneInput: {
    flex: 1,
  },
  errorText: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.error,
    marginTop: theme.spacing.xs,
  },
  legal: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.text.secondary,
    textAlign: 'center',
    marginTop: theme.spacing.lg,
    lineHeight: theme.typography.sizes.xs * theme.typography.lineHeights.loose,
  },
  legalLink: {
    color: theme.colors.primary,
    textDecorationLine: 'underline',
  },
});
