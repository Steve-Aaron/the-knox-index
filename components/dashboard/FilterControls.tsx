import React from 'react';
import { StyleSheet, View } from 'react-native';
import { TimeRangePicker, rangeLabel, type TimeRange } from '@/components/dashboard/TimeRangePicker';
import { LeaderboardSortChips } from '@/components/dashboard/LeaderboardSortChips';
import { PlatformChip, PlatformLogoFilter } from '@/components/primitives/PlatformLogoFilter';
import { FilterSelect } from '@/components/primitives/FilterSelect';
import { LEADERBOARD_SORTS } from '@/data/leaderboard';
import type { LeaderboardSortKey } from '@/data/types';
import type { PlatformFilter, SocialPlatform } from '@/lib/platforms';
import type { DashboardFilters, FilterSection } from '@/lib/stickyFilters';
import { spacing } from '@/theme/spacing';

/**
 * FilterControls
 * ---------------
 * The dashboard's global filters (period, platform, sort) in the layouts of
 * Figma 'Sticky filter bar':
 *   desktop — one row: period tabs, platform circles, sort chips
 *   mobile  — period tabs; platform circles and a sort select below
 *   compact — period select, sort select, the selected platform
 * Selects open the filter sheet at their section. The platform choice shows
 * only when the index reads more than one platform.
 *
 * One job: lay out the filter controls and report changes.
 */
export type FilterControlsLayout = 'desktop' | 'mobile' | 'compact';

interface Props {
  layout:           FilterControlsLayout;
  filters:          DashboardFilters;
  /** The index's platforms; one platform hides the platform choice. */
  platforms:        readonly SocialPlatform[];
  isRegistered:     boolean;
  onRangeChange:    (next: TimeRange) => void;
  onPlatformChange: (next: PlatformFilter) => void;
  onSortChange:     (next: LeaderboardSortKey) => void;
  onLockedTap:      (range: TimeRange) => void;
  onOpenSheet:      (section: FilterSection) => void;
}

export function sortLabel(key: LeaderboardSortKey): string {
  return LEADERBOARD_SORTS.find(s => s.key === key)?.label ?? '';
}

export function FilterControls({
  layout, filters, platforms, isRegistered,
  onRangeChange, onPlatformChange, onSortChange, onLockedTap, onOpenSheet,
}: Props) {
  const hasPlatformChoice = platforms.length > 1;

  const sortSelect = (
    <FilterSelect
      kind="sort"
      label={sortLabel(filters.sortKey)}
      accessibilityLabel="Sort by"
      onPress={() => onOpenSheet('sort')}
    />
  );

  if (layout === 'compact') {
    return (
      <View style={styles.compact}>
        <FilterSelect
          label={rangeLabel(filters.range)}
          accessibilityLabel="Period"
          onPress={() => onOpenSheet('period')}
        />
        {sortSelect}
        {hasPlatformChoice && <PlatformChip value={filters.platform} onPress={() => onOpenSheet('platform')} />}
      </View>
    );
  }

  if (layout === 'mobile') {
    return (
      <View style={styles.mobile}>
        <TimeRangePicker
          variant="compact"
          value={filters.range}
          onChange={onRangeChange}
          isRegistered={isRegistered}
          onLockedTap={onLockedTap}
        />
        <View style={styles.mobileRow}>
          {hasPlatformChoice && (
            <PlatformLogoFilter dense label="" platforms={platforms} value={filters.platform} onChange={onPlatformChange} />
          )}
          {sortSelect}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.desktop}>
      <TimeRangePicker
        variant="inline"
        value={filters.range}
        onChange={onRangeChange}
        isRegistered={isRegistered}
        onLockedTap={onLockedTap}
      />
      {hasPlatformChoice && (
        <PlatformLogoFilter platforms={platforms} value={filters.platform} onChange={onPlatformChange} />
      )}
      {/* Shrinks first: the chips scroll sideways when the row runs short. */}
      <View style={styles.desktopSort}>
        <LeaderboardSortChips value={filters.sortKey} onChange={onSortChange} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  desktop: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'space-between',
    gap:            spacing.xl,
  },
  desktopSort: {
    flexShrink: 1,
    minWidth:   0,
  },
  mobile: {
    gap: spacing.sm,
  },
  mobileRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           spacing.sm,
  },
  compact: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           spacing.sm,
  },
});
