import React from 'react';
import { View, Pressable, StyleSheet, Text } from 'react-native';

import { theme } from '../tokens/theme';

interface StarRatingProps {
  value: number;          // 0-5, supports half stars (3.5)
  onChange?: (value: number) => void; // If provided, renders interactive stars
  size?: number;
  showCount?: boolean;
  count?: number;
}

export function StarRating({
  value,
  onChange,
  size = 20,
  showCount = false,
  count,
}: StarRatingProps) {
  const stars = [1, 2, 3, 4, 5];

  const getStarFill = (star: number): 'full' | 'half' | 'empty' => {
    if (value >= star) return 'full';
    if (value >= star - 0.5) return 'half';
    return 'empty';
  };

  return (
    <View style={styles.row}>
      {stars.map((star) => {
        const fill = getStarFill(star);
        const color = fill === 'empty' ? theme.colors.border : '#F59E0B';

        if (onChange) {
          return (
            <Pressable key={star} onPress={() => onChange(star)} hitSlop={4}>
              <StarIcon size={size} fill={fill} color={color} />
            </Pressable>
          );
        }

        return <StarIcon key={star} size={size} fill={fill} color={color} />;
      })}

      {showCount && count !== undefined && (
        <Text style={[styles.count, { fontSize: size * 0.7 }]}>
          ({count})
        </Text>
      )}
    </View>
  );
}

function StarIcon({ size, fill, color }: { size: number; fill: 'full' | 'half' | 'empty'; color: string }) {
  // Using Unicode stars for simplicity — no icon library dependency
  const char = fill === 'full' ? '★' : fill === 'half' ? '⯨' : '☆';
  return (
    <Text style={{ fontSize: size, color, lineHeight: size * 1.2 }}>
      {char}
    </Text>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  count: {
    color: theme.colors.text.secondary,
    marginLeft: theme.spacing.xs,
  },
});
