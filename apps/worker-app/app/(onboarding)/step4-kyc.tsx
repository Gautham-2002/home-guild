import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { theme, Button, Card } from '@kaamwala/ui';
import { apiClient, storage, StorageKeys } from '@kaamwala/api-client';
import { KycStatus } from '@kaamwala/shared-types';

// HyperVerge SDK integration
// Install: npm install hyper-snap-sdk-react-native (PE1 will provide credentials)
// import HyperSnapSDK from 'hyper-snap-sdk-react-native';

type KycState = 'idle' | 'running' | 'polling' | 'approved' | 'in_review' | 'rejected';

const POLL_INTERVAL_MS  = 5_000;
const POLL_TIMEOUT_MS   = 3 * 60 * 1_000; // 3 minutes

export default function Step4KycScreen() {
  const router = useRouter();
  const [state, setState] = useState<KycState>('idle');
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const startKyc = async () => {
    setState('running');
    try {
      const { data: response } = await apiClient.post<{ data: { sdk_token: string } }>(
        '/kyc/initiate',
      );
      const sdkToken = response.data.sdk_token;

      // TODO: Replace with actual HyperVerge SDK call
      // HyperSnapSDK.init(sdkToken, HyperSnapSDK.ENV.SANDBOX);
      // const result = await new Promise((resolve, reject) => {
      //   HyperSnapSDK.startUserOnboarding(
      //     { transactionId: sdkToken },
      //     resolve,
      //     reject,
      //   );
      // });

      // Simulated SDK completion — remove when real SDK is integrated
      await new Promise((res) => setTimeout(res, 1500));

      startPolling();
    } catch (err) {
      setState('idle');
      Alert.alert('KYC Failed', 'Could not start KYC verification. Please try again.');
    }
  };

  const startPolling = () => {
    setState('polling');

    pollRef.current = setInterval(async () => {
      try {
        const { data: response } = await apiClient.get<{
          data: { kyc_status: KycStatus };
        }>('/kyc/status');
        const status = response.data.kyc_status;

        if (status === KycStatus.APPROVED) {
          stopPolling();
          setState('approved');
          storage.set(StorageKeys.ONBOARDING_STEP, 4);
          setTimeout(() => router.push('/(onboarding)/step5-portfolio'), 2_000);
        } else if (status === KycStatus.IN_REVIEW) {
          stopPolling();
          setState('in_review');
          storage.set(StorageKeys.ONBOARDING_STEP, 4);
        } else if (status === KycStatus.REJECTED) {
          stopPolling();
          setState('rejected');
        }
      } catch {
        // Ignore polling errors
      }
    }, POLL_INTERVAL_MS);

    timeoutRef.current = setTimeout(() => {
      stopPolling();
      if (state === 'polling') {
        setState('in_review');
        storage.set(StorageKeys.ONBOARDING_STEP, 4);
      }
    }, POLL_TIMEOUT_MS);
  };

  const stopPolling = () => {
    if (pollRef.current) clearInterval(pollRef.current);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
  };

  // ── State-specific UIs ────────────────────────────────────────────────────

  if (state === 'approved') {
    return (
      <View style={styles.resultContainer}>
        <Text style={styles.resultIcon}>✅</Text>
        <Text style={styles.resultTitle}>KYC Verified!</Text>
        <Text style={styles.resultSubtitle}>
          Identity confirmed. Proceeding to portfolio…
        </Text>
        <ActivityIndicator color={theme.colors.secondary} style={{ marginTop: theme.spacing.lg }} />
      </View>
    );
  }

  if (state === 'in_review') {
    return (
      <View style={styles.resultContainer}>
        <Text style={styles.resultIcon}>⏳</Text>
        <Text style={styles.resultTitle}>Under Review</Text>
        <Text style={styles.resultSubtitle}>
          Your documents are being reviewed. This usually takes 24–48 hours.
          You can continue with the other onboarding steps.
        </Text>
        <Button
          label="Continue to Portfolio →"
          onPress={() => {
            storage.set(StorageKeys.ONBOARDING_STEP, 4);
            router.push('/(onboarding)/step5-portfolio');
          }}
          fullWidth
          style={{ marginTop: theme.spacing.lg }}
        />
      </View>
    );
  }

  if (state === 'rejected') {
    return (
      <View style={styles.resultContainer}>
        <Text style={styles.resultIcon}>❌</Text>
        <Text style={styles.resultTitle}>KYC Rejected</Text>
        <Text style={styles.resultSubtitle}>
          Your identity could not be verified. Please ensure your documents are
          clear and valid, then try again.
        </Text>
        <Button
          label="Try Again"
          onPress={() => setState('idle')}
          fullWidth
          style={{ marginTop: theme.spacing.lg }}
        />
      </View>
    );
  }

  if (state === 'polling') {
    return (
      <View style={styles.resultContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.resultTitle}>Verifying your identity…</Text>
        <Text style={styles.resultSubtitle}>
          This usually takes under a minute. Please don't close the app.
        </Text>
      </View>
    );
  }

  // ── Idle state ────────────────────────────────────────────────────────────

  return (
    <View style={styles.container}>
      <Text style={styles.stepLabel}>Step 4 of 7</Text>
      <Text style={styles.title}>Identity Verification</Text>
      <Text style={styles.subtitle}>
        KYC is required to receive payments. It takes about 2 minutes.
      </Text>

      <Card style={styles.infoCard}>
        {[
          { icon: '🪪', text: 'Aadhaar card (front & back)' },
          { icon: '🤳', text: 'Live selfie for face match' },
          { icon: '🔒', text: 'Your data is encrypted and secure' },
          { icon: '⚡', text: 'Usually completes in under 60 seconds' },
        ].map(({ icon, text }) => (
          <View key={text} style={styles.infoRow}>
            <Text style={styles.infoIcon}>{icon}</Text>
            <Text style={styles.infoText}>{text}</Text>
          </View>
        ))}
      </Card>

      <View style={{ flex: 1 }} />

      <Button
        label={state === 'running' ? 'Launching KYC…' : 'Start KYC Verification'}
        onPress={startKyc}
        loading={state === 'running'}
        disabled={state === 'running'}
        fullWidth
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
    backgroundColor: theme.colors.background.secondary,
  },
  stepLabel: { fontSize: theme.typography.sizes.sm, color: theme.colors.primary, fontWeight: theme.typography.weights.semibold },
  title: { fontSize: theme.typography.sizes['2xl'], fontWeight: theme.typography.weights.bold, color: theme.colors.text.primary },
  subtitle: { fontSize: theme.typography.sizes.sm, color: theme.colors.text.secondary },
  infoCard: { gap: theme.spacing.md, padding: theme.spacing.lg },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  infoIcon: { fontSize: 24, width: 32, textAlign: 'center' },
  infoText: { flex: 1, fontSize: theme.typography.sizes.sm, color: theme.colors.text.primary },
  resultContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.xl,
    gap: theme.spacing.md,
    backgroundColor: theme.colors.background.secondary,
  },
  resultIcon: { fontSize: 72 },
  resultTitle: { fontSize: theme.typography.sizes['2xl'], fontWeight: theme.typography.weights.bold, color: theme.colors.text.primary, textAlign: 'center' },
  resultSubtitle: { fontSize: theme.typography.sizes.sm, color: theme.colors.text.secondary, textAlign: 'center', lineHeight: theme.typography.sizes.sm * theme.typography.lineHeights.loose },
});
