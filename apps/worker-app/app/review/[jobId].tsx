import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { theme } from '@kaamwala/ui';

// TODO Week 10: implement review submission screen

export default function ReviewScreen() {
  const { jobId } = useLocalSearchParams<{ jobId: string }>();

  return (
    <View style={styles.placeholder}>
      <Text style={styles.icon}>⭐</Text>
      <Text style={styles.title}>Leave a Review — Coming in Week 10</Text>
      <Text style={styles.subtitle}>Job ID: {jobId}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.background.primary,
  },
  icon: { fontSize: 48 },
  title: { fontSize: theme.typography.sizes.lg, fontWeight: theme.typography.weights.semibold, color: theme.colors.text.primary },
  subtitle: { fontSize: theme.typography.sizes.sm, color: theme.colors.text.secondary },
});
