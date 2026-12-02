import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet, Platform, ScrollView, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withSpring,
  useSharedValue,
} from 'react-native-reanimated';
import { useEffect } from 'react';
import { GlassSurface } from '@/components/primitives/GlassSurface';
import { DevLabel } from '@/components/primitives/DevLabel';
import { neutral, accent } from '@/theme/colors';
import { spacing, radius } from '@/theme/spacing';
import { type } from '@/theme/typography';
import { spring } from '@/theme/motion';
import { breakpoints } from '@/theme/breakpoints';

/**
 * TimeRangePicker
 * ----------------
 * Segmented pill for the time ranges. The "selected" highlight is a single
 * translated element behind the labels — shared-element feel; it follows the
 * measured option, so options may differ in width.
 * month / year / lifetime are locked behind registration.
 *
 * Variants:
 *   segmented — full width, equal options (the page controls; scrolls on mobile)
 *   inline    — sized to fit, 104px options (the desktop sticky filter bar)
 *   compact   — full width, short labels (the mobile filter controls)
 * One job: pick a time range.
 *
 * Note: ranges are yesterday only, the last 7 and 30 days (rolling) and this
 * year from 1 January, and map to the matching server-side range in
 * lib/bqQueries.ts.
 */
export type TimeRange = 'yesterday' | 'week' | 'month' | 'year' | 'lifetime';

interface Props {
  value:         TimeRange;
  onChange:      (next: TimeRange) => void;
  isRegistered?: boolean;
  /** Fired when an unregistered user taps a locked range. Parent decides
   *  how to handle (typically: show the registration interstitial). */
  onLockedTap?:  (range: TimeRange) => void;
  variant?:      'segmented' | 'inline' | 'compact';
}

const OPTIONS: { key: TimeRange; label: string; short: string }[] = [
  { key: 'yesterday', label: 'Yesterday',    short: 'Yesterday' },
  { key: 'week',      label: 'Last 7 days',  short: '7 days' },
  { key: 'month',     label: 'Last 30 days', short: '30 days' },
  { key: 'year',      label: 'This year',    short: 'Year' },
  { key: 'lifetime',  label: 'All data',     short: 'All data' },
];

/** Every range in display order, with its tab label. */
export const TIME_RANGES: readonly { key: TimeRange; label: string }[] = OPTIONS;

/** The tab label for a range, e.g. 'Last 7 days', for cards that name the period. */
export function rangeLabel(range: TimeRange): string {
  return OPTIONS.find(o => o.key === range)?.label ?? '';
}

export const LOCKED_RANGES: ReadonlySet<TimeRange> = new Set<TimeRange>(['month', 'year', 'lifetime']);

type OptionLayout = { x: number; width: number };

export function TimeRangePicker({ value, onChange, isRegistered = false, onLockedTap, variant = 'segmented' }: Props) {
  const { width } = useWindowDimensions();
  const isMobile = width < breakpoints.tablet;
  const scrolls = variant === 'segmented' && isMobile;

  const [layouts, setLayouts] = useState<Partial<Record<TimeRange, OptionLayout>>>({});
  const left     = useSharedValue(0);
  const pillW    = useSharedValue(0);
  const rowW     = useSharedValue(0);
  const placed   = useSharedValue(0);

  const target = layouts[value];
  useEffect(() => {
    if (!target) return;
    if (placed.value === 0) {
      // First measure: put the pill in place without sliding in from 0.
      left.value  = target.x;
      pillW.value = target.width;
      placed.value = 1;
      return;
    }
    left.value  = withSpring(target.x, spring.snappy);
    pillW.value = withSpring(target.width, spring.snappy);
  }, [target?.x, target?.width, left, pillW, placed]);

  const highlightStyle = useAnimatedStyle(() => {
    const w = Math.max(pillW.value, 0);
    // The spring overshoots; clamp so the pill never slides out of the row
    // past the first or last option, and still bounces in between.
    return {
      left:    Math.min(Math.max(left.value, 0), Math.max(rowW.value - w, 0)),
      width:   w,
      opacity: placed.value,
    };
  });

  const onOptionLayout = (key: TimeRange) => (e: LayoutChangeEvent) => {
    const { x, width: w } = e.nativeEvent.layout;
    setLayouts(prev => (prev[key]?.x === x && prev[key]?.width === w ? prev : { ...prev, [key]: { x, width: w } }));
  };

  const rowContent = (
    <View
      style={[styles.row, scrolls && styles.rowMobile, variant === 'compact' && styles.rowCompact]}
      onLayout={e => { rowW.value = e.nativeEvent.layout.width; }}
    >
      <Animated.View style={[styles.highlight, variant === 'segmented' && styles.highlightInset, highlightStyle]}>
        <View style={styles.highlightInner} />
      </Animated.View>
      {OPTIONS.map(opt => {
        const active = opt.key === value;
        const locked = !isRegistered && LOCKED_RANGES.has(opt.key);
        return (
          <Pressable
            key={opt.key}
            onLayout={onOptionLayout(opt.key)}
            onPress={() => {
              if (locked) onLockedTap?.(opt.key);
              else onChange(opt.key);
            }}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={[
              styles.option,
              scrolls && styles.optionMobile,
              variant === 'inline' && styles.optionInline,
              variant === 'compact' && styles.optionCompact,
              locked && styles.optionLocked,
            ]}
          >
            <Text
              style={[styles.label, { color: active ? neutral.text : neutral.textMid }]}
              numberOfLines={1}
            >
              {variant === 'compact' ? opt.short : opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );

  return (
    <GlassSurface style={variant === 'inline' ? styles.wrapInline : styles.wrap} radius={radius.pill}>
      <DevLabel name="TimeRangePicker" />
      <View
        style={[styles.outer, variant === 'inline' && styles.outerInline]}
        // Production-visible module marker: [data-component="dateSelector"].
        {...(Platform.OS === 'web' ? ({ dataSet: { component: 'dateSelector' } } as any) : {})}
      >
        {scrolls ? (
          // Mobile: scroll horizontally with fixed-width options so labels stay
          // readable instead of contracting. Equal widths keep the % highlight aligned.
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {rowContent}
          </ScrollView>
        ) : (
          rowContent
        )}
      </View>
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignSelf: 'stretch',
  },
  wrapInline: {
    alignSelf: 'flex-start',
  },
  outer: {
    padding: 4,
  },
  outerInline: {
    padding: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
    position: 'relative',
  },
  // Mobile: row sizes to its fixed-width options so the ScrollView can scroll it.
  rowMobile: {
    alignSelf: 'flex-start',
  },
  rowCompact: {
    justifyContent: 'space-between',
  },
  highlight: {
    position: 'absolute',
    top: 0,
    bottom: 0,
  },
  highlightInset: {
    padding: 2,
  },
  highlightInner: {
    flex: 1,
    backgroundColor: 'rgba(95,100,189,0.18)',
    borderWidth: 1,
    borderColor: accent.indigo,
    borderRadius: radius.pill,
    ...Platform.select({
      web: { boxShadow: `0 0 12px ${accent.indigo}73` } as any,
      default: {
        shadowColor: accent.indigo,
        shadowOpacity: 0.45,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 0 },
      },
    }),
  },
  option: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  // Mobile: fixed equal width per option (keeps the highlight aligned + readable).
  // flexBasis MUST be set here: `option` uses `flex: 1`, which expands to
  // flex-basis:0%. Overriding only flexGrow/flexShrink leaves that 0% basis in
  // place, and a definite flex-basis beats `width`, so the option collapsed to
  // 0px and clipped its label to nothing. Pinning the basis to the width fixes it.
  optionMobile: {
    flexGrow:   0,
    flexShrink: 0,
    flexBasis:  104,
    width:      104,
    paddingHorizontal: spacing.sm,
  },
  // Desktop sticky bar (Figma 'Sticky filter bar', Desktop): 104 × 27 tabs.
  optionInline: {
    flexGrow:   0,
    flexShrink: 0,
    flexBasis:  104,
    width:      104,
    height:     27,
    paddingVertical: 0,
  },
  // Mobile controls: tabs size to their short label, spread across the row.
  optionCompact: {
    flexGrow:   0,
    flexShrink: 0,
    flexBasis:  'auto',
    height:     31,
    paddingVertical:   0,
    paddingHorizontal: spacing.sm,
  },
  optionLocked: {
    opacity: 0.4,
  },
  label: {
    ...type.caption,
    fontSize: 12,
  },
});
