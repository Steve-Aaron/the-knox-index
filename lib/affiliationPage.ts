
import type { Politician, TopTrumpScores } from '@/data/types';
import type { GroupingMode } from '@/lib/tenants';
import type {
  AccountKpis,
  AccountPeriodData,
  KeyStatRank,
  RadarScores,
  SocialPlatform,
  StandingRow,
} from '@/data/account/types';
import type { AffiliationLeader } from '@/data/affiliation/types';
import { groupDisplayLabel } from '@/data/grouping';
import { postEngagementRate } from '@/lib/postMetrics';
import { buildContent, MAX_POSTS, toAccountPost, type BQAccountPagePostRow } from '@/lib/accountPage';

export function sanitiseGroupKey(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40);
}

function mean(values: number[]): number {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
}

export function groupKnoxFactor(members: Politician[], score: (p: Politician) => number = p => p.scores.knoxFactor): number {
  return Math.round(mean(members.map(score)));
}

export function pickLeader(members: Politician[]): AffiliationLeader | null {
  const leaders = members
    .filter(p => p.accountTypes?.some(t => t === 'party_leader' || t === 'prime_minister'))
    .sort((a, b) => b.totals.followers - a.totals.followers);
  const p = leaders[0];
  if (!p) return null;
  return {
    name:            p.name,
    displayJobTitle: p.displayJobTitle,
    slug:            p.slug ?? p.handle.replace(/^@/, ''),
    avatarUrl:       p.avatarUrl,
    initials:        p.avatarInitials,
    groupKey:        p.groupKey,
  };
}

const WINDOW_EACH_SIDE = 2;

export function buildGroupStandings(
  target: string,
  all: Politician[],
  mode: GroupingMode,
  byPeriod: boolean,
): KeyStatRank[] {
  const score = (p: Politician) => (byPeriod ? p.periodKnoxFactor ?? p.scores.knoxFactor : p.scores.knoxFactor);
  const buckets = new Map<string, Politician[]>();
  for (const p of all) buckets.set(p.groupKey, [...(buckets.get(p.groupKey) ?? []), p]);

  const groups = [...buckets.entries()]
    .map(([key, members]) => ({ key, members: members.length, knox: groupKnoxFactor(members, score) }))
    .sort((a, b) => b.knox - a.knox || b.members - a.members || a.key.localeCompare(b.key));

  const at = groups.findIndex(g => g.key === target);
  if (at < 0) return [];
  const size  = WINDOW_EACH_SIDE * 2 + 1;
  const start = Math.max(0, Math.min(at - WINDOW_EACH_SIDE, groups.length - size));
  const neighbours: StandingRow[] = groups.slice(start, start + size).map((g, i) => {
    const name = groupDisplayLabel(mode, g.key);
    return {
      rank:       start + i + 1,
      name,
      slug:       g.key,
      initials:   name.slice(0, 2).toUpperCase(),
      groupKey:   g.key,
      groupLabel: `${g.members} ${g.members === 1 ? 'member' : 'members'}`,
      knoxFactor: g.knox,
      isTarget:   g.key === target,
    };
  });

  const plural = mode === 'region' ? 'regions' : 'parties';
  return [{
    id:    mode === 'region' ? 'regions' : 'parties',
    label: `Among ${plural}`,
    short: plural.charAt(0).toUpperCase() + plural.slice(1),
    rank:  at + 1,
    total: groups.length,
    neighbours,
  }];
}

function buildGroupKpis(platformRows: Politician[]): AccountKpis {
  const sum = (k: 'postsInRange' | 'viewsInRange' | 'likesInRange' | 'commentsInRange' | 'sharesInRange' | 'savesInRange' | 'followers') =>
    platformRows.reduce((s, p) => s + (p.totals[k] ?? 0), 0);
  const posts = sum('postsInRange');
  const views = sum('viewsInRange');
  return {
    posts,
    followers:       sum('followers'),
    avgViewsPerPost: posts ? Math.round(views / posts) : 0,
    totalLikes:      sum('likesInRange'),
    engagementRate:  postEngagementRate({
      views, likes: sum('likesInRange'), comments: sum('commentsInRange'), shares: sum('sharesInRange'), saves: sum('savesInRange'),
    }),
  };
}

function meanScores(rows: Politician[]): RadarScores {
  const m = (k: keyof TopTrumpScores) => Math.round(mean(rows.map(r => r.scores[k])));
  return { virality: m('virality'), activity: m('frequency'), engagement: m('engagement'), followers: m('followers'), knoxFactor: m('knoxFactor') };
}

export interface PostAuthor {
  platformRow: Politician;
  member:      Politician;
}

export function buildGroupPeriod(
  platformRows: Politician[],
  rows: BQAccountPagePostRow[],
  authorOf: (row: BQAccountPagePostRow) => PostAuthor | undefined,
): AccountPeriodData {
  const current  = rows.filter(r => r.period === 'current');
  const previous = rows.filter(r => r.period === 'previous');

  const radar: AccountPeriodData['radar'] = {};
  for (const platform of ['tiktok', 'x'] as SocialPlatform[]) {
    const onPlatform = platformRows.filter(r => r.platform === platform);
    if (onPlatform.length) radar[platform] = meanScores(onPlatform);
  }

  return {
    kpis:  buildGroupKpis(platformRows),
    followerGrowth: null,
    radar,
    content: buildContent(current, previous),
    posts: [...current]
      .sort((a, b) => b.views - a.views)
      .slice(0, MAX_POSTS)
      .map(r => {
        const author = authorOf(r);
        return { ...toAccountPost(r, author?.platformRow.totals.followers ?? 0), authorId: author?.member.id };
      }),
  };
}
