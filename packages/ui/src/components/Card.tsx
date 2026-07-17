import React from 'react';
import type {
  ViewStyle} from 'react-native';
import {
  View,
  Pressable,
  StyleSheet
} from 'react-native';

import { theme } from '../tokens/theme';

interface CardProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: ViewStyle;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  elevated?: boolean;
}

export function Card({
  children,
  onPress,
  style,
  padding = 'md',
  elevated = true,
}: CardProps) {
  const content = (
    <View
      style={[
        styles.card,
        elevated && theme.shadows.sm,
        paddingStyles[padding],
        style,
      ]}
    >
      {children}
    </View>
  );

  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [{ opacity: pressed ? 0.9 : 1 }]}>
        {content}
      </Pressable>
    );
  }

  return content;
}

const paddingStyles = StyleSheet.create({
  none: { padding: 0 },
  sm:   { padding: theme.spacing.sm },
  md:   { padding: theme.spacing.md },
  lg:   { padding: theme.spacing.lg },
} as Record<'none' | 'sm' | 'md' | 'lg', ViewStyle>);

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.background.primary,
    borderRadius: theme.radii.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
  } as ViewStyle,
});
