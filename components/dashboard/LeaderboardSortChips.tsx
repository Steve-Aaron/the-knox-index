import React from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LEADERBOARD_SORTS } from '@/data/leaderboard';
import type { LeaderboardSortKey } from '@/data/types';
import { accent, glass, neutral } from '@/theme/colors';
import { radius, spacing } from '@/theme/spacing';
import { type } from '@/theme/typography';

interface Props {
  value:    LeaderboardSortKey;
  onChange: (next: LeaderboardSortKey) => void;
}

export function LeaderboardSortChips({ value, onChange }: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>SORT BY</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {LEADERBOARD_SORTS.map(s => {
          const isActive = s.key === value;
          return (
            <Pressable
              key={s.key}
              onPress={() => onChange(s.key)}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              style={({ pressed }) => [
                styles.chip,
                isActive && styles.chipActive,
                pressed && { opacity: 0.75 },
              ]}
            >
              <Text
                style={[styles.chipText, isActive && styles.chipTextActive]}
                numberOfLines={1}
              >
                {s.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  label: {
    ...type.caption,
    color: neutral.textDim,
    fontSize: 12,
    flexShrink: 0,
  },
  row: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  chip: {
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: glass.border,
    backgroundColor: glass.fill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    flexShrink: 0,
    ...Platform.select({
      web: {
        transitionProperty: 'border-color, background-color',
        transitionDuration: '160ms',
        cursor: 'pointer',
      } as any,
      default: {},
    }),
  },
  chipActive: {
    borderColor: accent.indigo,
    backgroundColor: 'rgba(95,100,189,0.12)',
  },
  chipText: {
    ...type.caption,
    color: neutral.textMid,
    fontSize: 12,
  },
  chipTextActive: {
    color: accent.indigo,
  },
});
