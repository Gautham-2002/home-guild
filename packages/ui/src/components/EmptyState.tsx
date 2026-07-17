import React from 'react';
import type { ViewStyle } from 'react-native';
import { View, Text, StyleSheet } from 'react-native';

import { theme } from '../tokens/theme';

import { Button } from './Button';

interface EmptyStateProps {
  title: string;
  subtitle?: string;
  /** Ionicons icon name — requires @expo/vector-icons to be installed in the consuming app */
  icon?: string;
  ctaLabel?: string;
  onCta?: () => void;
  style?: ViewStyle;
}

export function EmptyState({
  title,
  subtitle,
  icon,
  ctaLabel,
  onCta,
  style,
}: EmptyStateProps) {
  return (
    <View style={[styles.container, style]}>
      {icon && (
        <Text style={styles.iconFallback}>
          {getIconEmoji(icon)}
        </Text>
      )}
      <Text style={styles.title}>{title}</Text>
      {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      {ctaLabel && onCta && (
        <Button
          label={ctaLabel}
          onPress={onCta}
          variant="ghost"
          style={{ marginTop: theme.spacing.md }}
        />
      )}
    </View>
  );
}

/** Maps common Ionicon names to emoji fallbacks — avoids icon dependency in this package */
function getIconEmoji(icon: string): string {
  const map: Record<string, string> = {
    'briefcase-outline':    '💼',
    'search-outline':       '🔍',
    'notifications-outline':'🔔',
    'star-outline':         '⭐',
    'wallet-outline':       '💰',
    'chatbubble-outline':   '💬',
    'document-outline':     '📄',
    'image-outline':        '🖼',
  };
  return map[icon] ?? '📭';
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.xl,
    gap: theme.spacing.sm,
  },
  iconFallback: {
    fontSize: 56,
    marginBottom: theme.spacing.sm,
  },
  title: {
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.text.primary,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.secondary,
    textAlign: 'center',
    lineHeight: theme.typography.sizes.sm * theme.typography.lineHeights.normal,
  },
});
