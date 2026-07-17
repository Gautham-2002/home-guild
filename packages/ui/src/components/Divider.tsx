import React from 'react';
import type { ViewStyle } from 'react-native';
import { View, Text, StyleSheet } from 'react-native';

import { theme } from '../tokens/theme';

interface DividerProps {
  label?: string;
  style?: ViewStyle;
}

export function Divider({ label, style }: DividerProps) {
  if (!label) {
    return <View style={[styles.line, style]} />;
  }

  return (
    <View style={[styles.withLabel, style]}>
      <View style={styles.halfLine} />
      <Text style={styles.labelText}>{label}</Text>
      <View style={styles.halfLine} />
    </View>
  );
}

const styles = StyleSheet.create({
  line: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginVertical: theme.spacing.md,
  } as ViewStyle,
  withLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    marginVertical: theme.spacing.md,
  } as ViewStyle,
  halfLine: {
    flex: 1,
    height: 1,
    backgroundColor: theme.colors.border,
  } as ViewStyle,
  labelText: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.secondary,
    fontWeight: theme.typography.weights.medium,
  },
});
