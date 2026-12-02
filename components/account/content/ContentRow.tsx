import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { fmtCount } from '@/lib/format';
import { neutral, trend } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { font, type, weight } from '@/theme/typography';
import type { ContentSlice } from '@/data/account/types';
import { useContentColumns } from './contentColumns';

/**
 * ContentRow
 * -----------
 * One slice in the content table: dot, post count, label, average views per
 * post, share (of tags or of views), delta, with a share bar underneath. Hover previews and press pins the
 * slice; dims while another slice is highlighted.
 *
 * One job: render a single content slice.
 */
interface Props {
  slice:     ContentSlice;
  color:     string;
  /** Share of the largest slice — sizes the bar relative to the leader. */
  barRatio:  number;
  /** Completes the share for screen readers, e.g. 'of tags'. */
  shareOf:   string;
  showDelta: boolean;
  /** Another slice is highlighted — fade this one back. */
  dimmed:    boolean;
  /** This slice is pinned. */
  pinned:    boolean;
  onHover:   (key: string | null) => void;
  onPress:   (key: string) => void;
}

function fmtDelta(pp: number | null): string {
  // Nothing to compare with: leave the cell empty
  if (pp == null) return '';
  return `${pp > 0 ? '+' : ''}${pp.toFixed(1)}pp`;
}

export function ContentRow({ slice, color, barRatio, shareOf, showDelta, dimmed, pinned, onHover, onPress }: Props) {
  const contentColumns = useContentColumns();
  const pp = slice.deltaPp ?? 0;
  const deltaColor = pp > 0 ? trend.up : pp < 0 ? trend.downPp : neutral.textMid;

  return (
    <Pressable
      onPress={() => onPress(slice.key)}
      onHoverIn={() => onHover(slice.key)}
      onHoverOut={() => onHover(null)}
      accessibilityRole="button"
      accessibilityState={{ selected: pinned }}
      accessibilityLabel={`${slice.label}, ${slice.posts} posts, ${(slice.share * 100).toFixed(1)}% ${shareOf}`}
      style={[styles.wrap, dimmed && styles.dimmed]}
    >
      <View style={styles.row}>
        <View style={[styles.dot, { backgroundColor: color }]} />
        <Text style={[styles.posts, { color }]}>{slice.posts}</Text>
        <Text style={styles.label} numberOfLines={1}>{slice.label}</Text>
        <Text style={[styles.num, styles.bold, contentColumns.views]}>{fmtCount(slice.avgViews)}</Text>
        <Text style={[styles.num, styles.dim, contentColumns.share]}>
          {(slice.share * 100).toFixed(1)}%
        </Text>
        {showDelta ? (
          <Text style={[styles.num, styles.bold, styles.delta, contentColumns.delta, { color: deltaColor }]}>
            {fmtDelta(slice.deltaPp)}
          </Text>
        ) : null}
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${barRatio * 100}%`, backgroundColor: color }]} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.sm,
    ...Platform.select({
      web: { cursor: 'pointer', transitionProperty: 'opacity', transitionDuration: '160ms' } as any,
      default: {},
    }),
  },
  dimmed: {
    opacity: 0.35,
  },
  row: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           spacing.sm,
  },
  dot: {
    width:        8,
    height:       8,
    borderRadius: 4,
  },
  posts: {
    ...type.body,
    fontWeight: weight.semiBold,
    fontSize:   15,
    minWidth:   32,
  },
  label: {
    ...type.body,
    fontWeight: weight.semiBold,
    fontSize:   15,
    color:      neutral.text,
    flex:       1,
  },
  num: {
    fontFamily: font.mono,
    fontSize:   14,
    color:      neutral.text,
    textAlign:  'right',
  },
  bold: {
    fontWeight: weight.bold,
  },
  delta: {
    fontSize: 12,
  },
  dim: {
    color: neutral.textMid,
  },
  track: {
    height:          4,
    borderRadius:    2,
    backgroundColor: 'rgba(255,255,255,0.08)',
    overflow:        'hidden',
  },
  fill: {
    height:       '100%',
    borderRadius: 2,
  },
});
