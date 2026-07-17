import React, { useRef, useEffect } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  Pressable,
  Platform,
} from 'react-native';

import { theme } from '../tokens/theme';

interface OTPInputProps {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  disabled?: boolean;
  error?: boolean;
}

export function OTPInput({
  value,
  onChange,
  length = 6,
  disabled = false,
  error = false,
}: OTPInputProps) {
  const inputRef = useRef<TextInput>(null);

  // Focus the hidden input on mount
  useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 100);
  }, []);

  const digits = Array.from({ length }, (_, i) => value[i] ?? '');

  const handleChange = (text: string) => {
    // Strip non-numeric, limit to `length` chars, handle paste
    const cleaned = text.replace(/\D/g, '').slice(0, length);
    onChange(cleaned);
  };

  return (
    <Pressable style={styles.container} onPress={() => inputRef.current?.focus()}>
      {/* Hidden real input — captures keyboard */}
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={handleChange}
        keyboardType="number-pad"
        maxLength={length}
        style={styles.hiddenInput}
        caretHidden
        autoComplete={Platform.OS === 'android' ? 'sms-otp' : 'one-time-code'}
        textContentType="oneTimeCode"
        editable={!disabled}
      />

      {/* Visual digit boxes */}
      <View style={styles.boxes}>
        {digits.map((digit, index) => (
          <View
            key={index}
            style={[
              styles.box,
              value.length === index && styles.boxActive,
              digit && styles.boxFilled,
              error && styles.boxError,
            ]}
          >
            {/* Blinking cursor in the active empty box */}
            {value.length === index && !digit ? (
              <View style={styles.cursor} />
            ) : null}
            {digit ? (
              <TextInput
                style={styles.digitText}
                value={digit}
                editable={false}
                pointerEvents="none"
              />
            ) : null}
          </View>
        ))}
      </View>
    </Pressable>
  );
}

const BOX_SIZE = 48;
const BOX_GAP = theme.spacing.sm;

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  hiddenInput: {
    position: 'absolute',
    opacity: 0,
    width: 1,
    height: 1,
  },
  boxes: {
    flexDirection: 'row',
    gap: BOX_GAP,
  },
  box: {
    width: BOX_SIZE,
    height: BOX_SIZE,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.background.primary,
  },
  boxActive: {
    borderColor: theme.colors.primary,
    borderWidth: 2,
  },
  boxFilled: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryLight,
  },
  boxError: {
    borderColor: theme.colors.error,
    backgroundColor: theme.colors.errorLight,
  },
  cursor: {
    width: 2,
    height: 22,
    backgroundColor: theme.colors.primary,
    borderRadius: 1,
  },
  digitText: {
    fontSize: theme.typography.sizes.xl,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.text.primary,
    textAlign: 'center',
    padding: 0,
  },
});
