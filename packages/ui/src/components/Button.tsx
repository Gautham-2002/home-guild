import React from 'react';
import type {
  ViewStyle,
  TextStyle} from 'react-native';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet
} from 'react-native';

import { theme } from '../tokens/theme';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'warning';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: ViewStyle;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  style,
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <TouchableOpacity
      style={[
        styles.base,
        styles[variant],
        styles[size],
        fullWidth && styles.fullWidth,
        isDisabled && styles.disabled,
        style,
      ]}
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === 'ghost' ? theme.colors.primary : theme.colors.text.inverse}
          size="small"
        />
      ) : (
        <Text style={[styles.label, labelStyles[variant], sizeTextStyles[size]]}>
          {label}
        </Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: theme.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  } as ViewStyle,

  // Variants
  primary:   { backgroundColor: theme.colors.primary } as ViewStyle,
  secondary: { backgroundColor: theme.colors.secondary } as ViewStyle,
  ghost: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
  } as ViewStyle,
  danger:  { backgroundColor: theme.colors.error } as ViewStyle,
  warning: { backgroundColor: theme.colors.warning } as ViewStyle,

  // Sizes
  sm: { paddingVertical: theme.spacing.sm,  paddingHorizontal: theme.spacing.md,  height: 36 } as ViewStyle,
  md: { paddingVertical: theme.spacing.md,  paddingHorizontal: theme.spacing.lg,  height: 48 } as ViewStyle,
  lg: { paddingVertical: theme.spacing.lg,  paddingHorizontal: theme.spacing.xl,  height: 56 } as ViewStyle,

  fullWidth: { width: '100%' } as ViewStyle,
  disabled:  { opacity: 0.5 } as ViewStyle,

  label: {
    fontWeight: theme.typography.weights.semibold,
  } as TextStyle,
});

const labelStyles = StyleSheet.create({
  primary:   { color: theme.colors.text.inverse },
  secondary: { color: theme.colors.text.inverse },
  ghost:     { color: theme.colors.primary },
  danger:    { color: theme.colors.text.inverse },
  warning:   { color: theme.colors.text.inverse },
} as Record<Variant, TextStyle>);

const sizeTextStyles = StyleSheet.create({
  sm: { fontSize: theme.typography.sizes.sm },
  md: { fontSize: theme.typography.sizes.base },
  lg: { fontSize: theme.typography.sizes.lg },
} as Record<Size, TextStyle>);
