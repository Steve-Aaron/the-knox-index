import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { AccountWidget } from '@/components/account/layout/AccountWidget';
import { useAccountLayout } from '@/components/account/layout/accountLayout';
import { WidgetHeader } from '@/components/account/layout/WidgetHeader';
import { WidgetEmpty } from '@/components/account/layout/WidgetEmpty';
import { PillToggle, type PillOption } from '@/components/primitives/PillToggle';
import { SegmentedControl, type Segment } from '@/components/primitives/SegmentedControl';
import { track } from '@/lib/analytics';
import { neutral } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { type } from '@/theme/typography';
import { prevPeriodLabel } from '@/data/account/periodLabels';
import type { AccountPeriodData, ContentDimension, ContentMeasure, TimeRange } from '@/data/account/types';
import { ContentDonut } from './ContentDonut';
import { groupSlices } from './contentGroups';
import { ContentSummary } from './ContentSummary';
import { ContentTable } from './ContentTable';
import { useSliceHighlight } from './useSliceHighlight';

/**
 * ContentCard
 * ------------
 * What the account posts about, sliced by type, subject or style: summary
 * figures, a share donut, and the per-slice table. Shares are of tags by
 * default; a toggle switches to share of views (see ContentMeasure). With too few
 * tagged posts the donut is left out and the table reads as a plain list. Donut and table
 * share one highlighted slice: hover previews it, press pins it. With a
 * fixed height (desktop) everything under the header scrolls as one, so the
 * card matches Performance; otherwise it grows. On mobile the ranked list
 * comes before the donut. No posts in the period → an empty state.
 *
 * One job: compose the content breakdown for the chosen dimension.
 */
interface Props {
  content: AccountPeriodData['content'];
  range:   TimeRange;
  /** Fixed height (desktop): the body scrolls. Omit to grow with the list. */
  height?: number;
  /** Layout from the parent, e.g. flex share in a row. */
  style?:  ViewStyle;
}

const DIMENSIONS: Segment<ContentDimension>[] = [
  { value: 'type',     label: 'Type' },
  { value: 'subjects', label: 'Subjects' },
  { value: 'styles',   label: 'Styles' },
];

const COLUMN_LABEL: Record<ContentDimension, string> = {
  type:     'Type',
  subjects: 'Topic',
  styles:   'Style',
};

/** Under this many tagged posts a donut says nothing, so only the list shows. */
const FEW_POSTS = 5;

const SLICE_NOUN: Record<ContentDimension, string> = {
  type:     'types',
  subjects: 'subjects',
  styles:   'styles',
};

const MEASURES: PillOption<ContentMeasure>[] = [
  { value: 'tags',  label: 'Posts' },
  { value: 'views', label: 'Views' },
];

/** Completes a share, e.g. '31.2% of tags'. */
const SHARE_OF: Record<ContentMeasure, string> = {
  tags:  'of tags',
  views: 'of views',
};

const INFO_TEXT = 'Every post is tagged by type, subject and style. Posts shows how often each one is used, as a share of all tags. Views shows its share of the views, with each post\'s views split evenly across its tags: an estimate, as we cannot tell which tag drew them. Either way the slices add up to 100%. Subjects are grouped under their main topic unless a subtopic stands out. Avg views is the average for posts with that tag. Small slices are grouped into Other.';

export function ContentCard({ content, range, height, style }: Props) {
  const { isMobile } = useAccountLayout();
  // A dimension with a single slice says nothing (e.g. an account that posts
  // only videos), so its tab is hidden until there is something to compare.
  const segments = DIMENSIONS.filter(d => content[d.value].slices.tags.length > 1);
  const [picked, setDimension] = useState<ContentDimension>('subjects');
  const dimension = segments.some(d => d.value === picked) ? picked : (segments[0]?.value ?? picked);
  const breakdown = content[dimension];
  // Without views (none tracked yet) a share of views says nothing.
  const hasViews = breakdown.slices.views.some(s => s.share > 0);
  const [pickedMeasure, setMeasure] = useState<ContentMeasure>('tags');
  const measure = hasViews ? pickedMeasure : 'tags';
  const slices = breakdown.slices[measure];
  const groups = useMemo(() => groupSlices(slices), [slices]);
  const prevLabel = prevPeriodLabel(range);
  // New dimension or data → nothing highlighted. Switching the measure keeps
  // the slice: it is the same tag, measured another way.
  const highlight = useSliceHighlight(breakdown);

  const changeMeasure = (next: ContentMeasure) => {
    try { track('content_measure_changed', { measure: next, old_measure: measure, dimension }); } catch {}
    setMeasure(next);
  };

  const donut = (
    <ContentDonut
      breakdown={breakdown}
      groups={groups}
      sliceNoun={SLICE_NOUN[dimension]}
      shareOf={SHARE_OF[measure]}
      activeKey={highlight.activeKey}
      onSliceHover={highlight.hover}
      onSlicePress={highlight.toggle}
    />
  );
  const table = (
    <ContentTable
      slices={slices}
      groups={groups}
      columnLabel={COLUMN_LABEL[dimension]}
      shareOf={SHARE_OF[measure]}
      prevLabel={prevLabel}
      highlight={highlight}
    />
  );

  const fewPosts = breakdown.taggedPosts < FEW_POSTS;
  const notes = [
    fewPosts && breakdown.taggedPosts > 0
      ? `Only ${breakdown.taggedPosts} tagged ${breakdown.taggedPosts === 1 ? 'post' : 'posts'} in this period, so there is no chart.`
      : null,
    breakdown.untaggedPosts > 0
      ? `${breakdown.untaggedPosts} of ${breakdown.totalPosts} posts are not tagged yet and are left out.`
      : null,
  ].filter(Boolean) as string[];

  const body = breakdown.totalPosts === 0 ? (
    <WidgetEmpty
      title="No content data"
      body="Content subjects will appear here once posts are tracked."
    />
  ) : (
    <>
      {hasViews ? (
        <PillToggle options={MEASURES} value={measure} onChange={changeMeasure} accessibilityLabel="Share of" />
      ) : null}
      <ContentSummary breakdown={breakdown} top={slices[0]} />
      {fewPosts ? table : isMobile ? <>{table}{donut}</> : <>{donut}{table}</>}
      {notes.map(n => <Text key={n} style={styles.note}>{n}</Text>)}
    </>
  );

  return (
    <AccountWidget
      height={height}
      style={style}
      infoText={INFO_TEXT}
    >
      <WidgetHeader
        kicker="Content types / subjects / styles"
        kickerColor={neutral.textMid}
        title="Content"
        right={segments.length > 0
          ? <SegmentedControl segments={segments} value={dimension} onChange={setDimension} />
          : undefined}
      />
      {height != null ? (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
          {body}
        </ScrollView>
      ) : (
        <View style={styles.body}>{body}</View>
      )}
    </AccountWidget>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex:      1,
    minHeight: 0,
  },
  body: {
    flexGrow: 1, // lets the empty state centre in the fixed-height card
    gap:      spacing.base,
  },
  note: {
    ...type.body,
    fontSize: 13,
    color:    neutral.textMid,
  },
});
