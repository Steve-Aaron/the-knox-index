import React from 'react';
import { Platform, Pressable, StyleSheet, Text } from 'react-native';
import { CalendarIcon, ChevronDownIcon, PlatformsIcon, SortIcon } from '@/components/primitives/FilterIcons';
import { glass, neutral } from '@/theme/colors';
import { radius, spacing } from '@/theme/spacing';
import { type } from '@/theme/typography';

/**
 * FilterSelect
 * -------------
 * A compact filter pill (Figma 'Filter select'): optional kind icon, the
 * current value, a down chevron. It does not hold the options itself; the
 * caller opens them (on mobile, the filter sheet).
 *
 * One job: show a filter's current value and report a press.
 */
export type FilterSelectKind = 'period' | 'sort' | 'platform';

interface Props {
  label:    string;
  onPress:  () => void;
  /** Leading icon; omitted, the pill shows the value alone. */
  kind?:    FilterSelectKind;
  /** Read out before the value, e.g. 'Sort by'. */
  accessibilityLabel: string;
}

const ICONS: Record<FilterSelectKind, React.ComponentType> = {
  period:   CalendarIcon,
  sort:     SortIcon,
  platform: PlatformsIcon,
};

export function FilterSelect({ label, onPress, kind, accessibilityLabel }: Props) {
  const Icon = kind ? ICONS[kind] : null;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${accessibilityLabel}: ${label}`}
      style={({ pressed }) => [styles.pill, pressed && styles.pressed]}
    >
      {Icon ? <Icon /> : null}
      <Text style={styles.label} numberOfLines={1}>{label}</Text>
      <ChevronDownIcon />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection:   'row',
    alignItems:      'center',
    gap:             6,
    height:          36,
    paddingLeft:     spacing.md,
    paddingRight:    10,
    borderRadius:    radius.pill,
    borderWidth:     1,
    borderColor:     glass.border,
    backgroundColor: glass.fill,
    flexShrink:      0,
    ...Platform.select({ web: { cursor: 'pointer' } as any, default: {} }),
  },
  pressed: { opacity: 0.75 },
  label: {
    ...type.caption,
    color: neutral.text,
  },
});
