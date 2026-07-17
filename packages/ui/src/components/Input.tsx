import React, { useState } from 'react';
import type {
  TextInputProps,
  ViewStyle} from 'react-native';
import {
  View,
  Text,
  TextInput,
  StyleSheet
} from 'react-native';

import { theme } from '../tokens/theme';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  helper?: string;
  style?: ViewStyle;
  inputStyle?: ViewStyle;
}

export function Input({
  label,
  error,
  helper,
  style,
  inputStyle,
  ...textInputProps
}: InputProps) {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View style={[styles.container, style]}>
      {label && <Text style={styles.label}>{label}</Text>}

      <TextInput
        style={[
          styles.input,
          isFocused && styles.inputFocused,
          error && styles.inputError,
          textInputProps.multiline && styles.inputMultiline,
          inputStyle,
        ]}
        placeholderTextColor={theme.colors.text.disabled}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        {...textInputProps}
      />

      {error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : helper ? (
        <Text style={styles.helperText}>{helper}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: theme.spacing.xs,
  },
  label: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.text.primary,
  },
  input: {
    height: 48,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.md,
    fontSize: theme.typography.sizes.base,
    color: theme.colors.text.primary,
    backgroundColor: theme.colors.background.primary,
  },
  inputFocused: {
    borderColor: theme.colors.borderFocus,
  },
  inputError: {
    borderColor: theme.colors.error,
  },
  inputMultiline: {
    height: 'auto',
    minHeight: 96,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.md,
    textAlignVertical: 'top',
  },
  errorText: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.error,
  },
  helperText: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.text.secondary,
  },
});
