import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme } from '@kaamwala/ui';

// TODO Week 9: implement active jobs screen
// - List of matched/in_progress jobs
// - Mark Started / Mark Completed buttons
// - Timer showing how long since job was matched

export default function ActiveJobsScreen() {
  return (
    <View style={styles.placeholder}>
      <Text style={styles.icon}>🔨</Text>
      <Text style={styles.title}>Active Jobs — Coming in Week 9</Text>
      <Text style={styles.subtitle}>
        Your matched and in-progress jobs will appear here.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.xl,
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.background.secondary,
  },
  icon: { fontSize: 48 },
  title: { fontSize: theme.typography.sizes.lg, fontWeight: theme.typography.weights.semibold, color: theme.colors.text.primary, textAlign: 'center' },
  subtitle: { fontSize: theme.typography.sizes.sm, color: theme.colors.text.secondary, textAlign: 'center' },
});
