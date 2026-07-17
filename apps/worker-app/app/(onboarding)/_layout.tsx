import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Stack, usePathname } from 'expo-router';
import { theme } from '@kaamwala/ui';

const STEPS = [
  { key: 'step1', label: 'Profile' },
  { key: 'step2', label: 'Skills' },
  { key: 'step3', label: 'Area' },
  { key: 'step4', label: 'KYC' },
  { key: 'step5', label: 'Photos' },
  { key: 'step6', label: 'Hours' },
  { key: 'step7', label: 'Payout' },
];

function getStepIndex(pathname: string): number {
  const match = pathname.match(/step(\d)/);
  return match ? parseInt(match[1]!, 10) - 1 : 0;
}

function ProgressHeader() {
  const pathname = usePathname();
  const currentIdx = getStepIndex(pathname);

  return (
    <View style={styles.progressContainer}>
      {STEPS.map((step, idx) => (
        <React.Fragment key={step.key}>
          <View style={styles.stepWrapper}>
            <View
              style={[
                styles.stepDot,
                idx < currentIdx  && styles.stepDotCompleted,
                idx === currentIdx && styles.stepDotActive,
              ]}
            >
              {idx < currentIdx && <Text style={styles.stepCheckmark}>✓</Text>}
              {idx === currentIdx && <Text style={styles.stepNumber}>{idx + 1}</Text>}
              {idx > currentIdx  && <Text style={styles.stepNumberFuture}>{idx + 1}</Text>}
            </View>
          </View>
          {idx < STEPS.length - 1 && (
            <View style={[styles.connector, idx < currentIdx && styles.connectorCompleted]} />
          )}
        </React.Fragment>
      ))}
    </View>
  );
}

export default function OnboardingLayout() {
  return (
    <View style={{ flex: 1 }}>
      <ProgressHeader />
      <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
        <Stack.Screen name="step1-profile" />
        <Stack.Screen name="step2-category" />
        <Stack.Screen name="step3-area" />
        <Stack.Screen name="step4-kyc" />
        <Stack.Screen name="step5-portfolio" />
        <Stack.Screen name="step6-availability" />
        <Stack.Screen name="step7-payout" />
      </Stack>
    </View>
  );
}

const DOT_SIZE = 28;
const styles = StyleSheet.create({
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    backgroundColor: theme.colors.background.primary,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  stepWrapper: {
    alignItems: 'center',
  },
  stepDot: {
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    borderWidth: 2,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.background.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotActive: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primary,
  },
  stepDotCompleted: {
    borderColor: theme.colors.secondary,
    backgroundColor: theme.colors.secondary,
  },
  stepCheckmark: {
    color: '#fff',
    fontSize: 14,
    fontWeight: theme.typography.weights.bold,
  },
  stepNumber: {
    color: '#fff',
    fontSize: 12,
    fontWeight: theme.typography.weights.semibold,
  },
  stepNumberFuture: {
    color: theme.colors.text.disabled,
    fontSize: 12,
    fontWeight: theme.typography.weights.semibold,
  },
  connector: {
    flex: 1,
    height: 2,
    backgroundColor: theme.colors.border,
    marginHorizontal: 2,
  },
  connectorCompleted: {
    backgroundColor: theme.colors.secondary,
  },
});
