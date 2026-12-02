import type { TimeRange } from '@/components/dashboard/TimeRangePicker';
import type { PlatformFilter } from '@/lib/platforms';
import type { LeaderboardSortKey } from '@/data/types';

/**
 * The dashboard's sticky filters, as pure functions: which way the page is
 * scrolling, whether the sticky bar shows, and how many filters differ from
 * their defaults (the filter sheet's 'Reset (n)').
 */

export interface DashboardFilters {
  range:    TimeRange;
  platform: PlatformFilter;
  sortKey:  LeaderboardSortKey;
}

/** A section of the mobile filter sheet; the select pressed opens its own. */
export type FilterSection = 'period' | 'platform' | 'sort';

export type ScrollDirection = 'up' | 'down';

export interface ScrollTrack {
  /** Offset the direction was last decided at. */
  y:         number;
  direction: ScrollDirection;
}

/** Moves smaller than this keep the direction: trackpads and momentum jitter. */
export const SCROLL_JITTER_PX = 6;

export function trackScroll(prev: ScrollTrack, y: number): ScrollTrack {
  const delta = y - prev.y;
  if (Math.abs(delta) < SCROLL_JITTER_PX) return prev;
  return { y, direction: delta > 0 ? 'down' : 'up' };
}

/**
 * The bar shows once the page's own filter controls have scrolled out of
 * view. On mobile it shows only while scrolling up, so reading down the page
 * gets the whole screen.
 */
export function stickyBarVisible(opts: {
  y:              number;
  controlsBottom: number | null;
  direction:      ScrollDirection;
  onScrollUpOnly: boolean;
}): boolean {
  const { y, controlsBottom, direction, onScrollUpOnly } = opts;
  if (controlsBottom == null || y < controlsBottom) return false;
  return !onScrollUpOnly || direction === 'up';
}

export function changedFilterCount(filters: DashboardFilters, defaults: DashboardFilters): number {
  return (Object.keys(defaults) as (keyof DashboardFilters)[])
    .filter(k => filters[k] !== defaults[k]).length;
}
