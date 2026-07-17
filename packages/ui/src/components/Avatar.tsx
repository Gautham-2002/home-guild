import React from 'react';
import type { ViewStyle } from 'react-native';
import { View, Text, StyleSheet } from 'react-native';

import { theme } from '../tokens/theme';

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

interface AvatarProps {
  name?: string | null;
  uri?: string | null;
  size?: AvatarSize;
  style?: ViewStyle;
}

const SIZE_MAP: Record<AvatarSize, number> = {
  xs: 24,
  sm: 32,
  md: 40,
  lg: 56,
  xl: 80,
};

const FONT_SIZE_MAP: Record<AvatarSize, number> = {
  xs: 10,
  sm: 13,
  md: 16,
  lg: 22,
  xl: 30,
};

function getInitials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');
}

function getColorFromName(name: string): string {
  const colors = [
    '#2563EB', '#16A34A', '#DC2626', '#D97706',
    '#7C3AED', '#DB2777', '#0891B2', '#059669',
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

export function Avatar({ name, uri, size = 'md', style }: AvatarProps) {
  const dimension = SIZE_MAP[size];
  const fontSize = FONT_SIZE_MAP[size];
  const initials = name ? getInitials(name) : '?';
  const bgColor = name ? getColorFromName(name) : theme.colors.border;

  const sizeStyle: ViewStyle = {
    width: dimension,
    height: dimension,
    borderRadius: dimension / 2,
  };

  if (uri) {
    // Use expo-image for caching — imported lazily to keep this package light
    // Apps using Avatar must have expo-image installed
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { Image } = require('expo-image') as typeof import('expo-image');
    return (
      <Image
        source={{ uri }}
        style={[sizeStyle, style]}
        contentFit="cover"
        transition={200}
      />
    );
  }

  return (
    <View style={[styles.fallback, sizeStyle, { backgroundColor: bgColor }, style]}>
      <Text style={[styles.initials, { fontSize }]}>{initials}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: '#FFFFFF',
    fontWeight: theme.typography.weights.semibold,
  },
});
