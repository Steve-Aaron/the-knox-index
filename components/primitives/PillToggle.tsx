import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { DevLabel } from '@/components/primitives/DevLabel';
import { glass, neutral } from '@/theme/colors';
import { radius, spacing } from '@/theme/spacing';
import { type } from '@/theme/typography';

/**
 * PillToggle
 * -----------
 * A row of small uppercase pills, one selected (Figma "Chip": indigo tint
 * when active), e.g. POSTS / VIEWS on the Content card. Lighter than
 * SegmentedControl: it switches how a widget measures, not what it shows.
 *
 * One job: pick one of a few options.
 */
export interface PillOption<T extends string> {
  value: T;
  label: string;
}

interface Props<T extends string> {
  options:  PillOption<T>[];
  value:    T;
  onChange: (next: T) => void;
  /** Names the group for screen readers, e.g. 'Share of'. */
  accessibilityLabel?: string;
}

export function PillToggle<T extends string>({ options, value, onChange, accessibilityLabel }: Props<T>) {
  return (
    <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel}>
      <DevLabel name="PillToggle" />
      {options.map(opt => {
        const active = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            onPress={() => { if (!active) onChange(opt.value); }}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            style={({ pressed }) => [styles.pill, active && styles.pillActive, pressed && styles.pressed]}
          >
            <Text style={[styles.label, active && styles.labelActive]}>{opt.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignSelf:     'flex-start',
    gap:           spacing.xs,
  },
  pill: {
    paddingHorizontal: spacing.sm,
    paddingVertical:   6,
    borderRadius:      radius.pill,
    borderWidth:       1,
    borderColor:       glass.border,
    backgroundColor:   glass.fill,
    ...Platform.select({
      web: {
        cursor:             'pointer',
        transitionProperty: 'border-color, background-color',
        transitionDuration: '160ms',
      } as any,
      default: {},
    }),
  },
  pillActive: {
    backgroundColor: 'rgba(95,100,189,0.16)',
    borderColor:     'rgba(95,100,189,0.5)',
  },
  pressed: {
    opacity: 0.75,
  },
  label: {
    ...type.caption,
    color: neutral.textMid,
  },
  labelActive: {
    color: neutral.text,
  },
});
