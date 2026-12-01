/**
 * app/api/account-page+api.ts
 * ----------------------------
 * GET /api/account-page?handle=keirstarmer&range=week&platform=all
 *
 * `handle` may be a TikTok handle, an X handle or a person slug: all three
 * resolve to the same person, whose TikTok and X accounts are read together.
 * `platform` (all | tiktok | x) picks which of them the page covers; it falls
 * back to 'all' when the person is not on the requested platform.
 *
 * Everything the account page (/account/[handle]) renders except post
 * benchmarks, which the page takes from /api/benchmarks.
 *
 * Response: AccountPageApiResponse (see data/account/types.ts)
 */

import { query } from '@/lib/bigquery';
import { guardTenant } from '@/lib/tenantGuard';
import { signMediaFields, signGcsUrl } from '@/lib/gcs';
import { safeErrorDetail } from '@/lib/errors';
import { dataCacheHeaders } from '@/lib/cacheHeaders';
import { transformToPoliticians } from '@/data/transformers';
import {
  parseRange,
  sanitiseHandle,
  buildAccountsSQL,
  buildAccountPagePostsSQL,
  buildLastPostDateSQL,
} from '@/lib/bqQueries';
import { buildKeyStats, buildPeriod, buildProfile, type BQAccountPagePostRow } from '@/lib/accountPage';
import type { BQAccountRow } from '@/data/transformers';
import type { AccountPageApiResponse, AccountPlatform, SocialPlatform } from '@/data/account/types';
import { queryParams } from '@/lib/bigquery';
import { buildXAccountsSQL, buildXAccountPagePostsSQL, buildXLastPostDateSQL } from '@/lib/xQueries';
import { signTweetMedia } from '@/lib/xPosts';
import { mergeByPerson } from '@/lib/platformMerge';
import { alignScoresToHome } from '@/lib/sharedScores';
import { parsePlatformFilter } from '@/lib/platforms';
import { guestOpenPeople, personKey } from '@/lib/guestAccess';
import { followerSnapshots, mergeByPerson as mergeGrowth } from '@/lib/followerGrowth';
import type { Politician } from '@/data/types';
import type { GroupingMode } from '@/lib/tenants';

export async function GET(request: Request): Promise<Response> {
  // The account page is NOT part of the open guest view: its per-account data
  // is refused on a waitlist tenant unless the caller is approved.
  const { tenant, denied } = await guardTenant(request, { requireFullAccess: true });
  if (denied) return denied;
  const dashboardId = tenant.dashboardId;

  const params = new URL(request.url).searchParams;
  const handle = sanitiseHandle(params.get('handle') ?? '');
  const range  = parseRange(params.get('range'), 'week');
  const requested: AccountPlatform = parsePlatformFilter(params.get('platform'));
  const xEnabled = (tenant.platforms ?? []).includes('x');

  if (!handle) {
    return Response.json({ error: 'Missing handle parameter' }, { status: 400 });
  }

  try {
    // 1. Every account on each platform: scores, peer ranks and group sizes.
    //    No recent posts are needed here, so the transformer gets none.
    //    Plus every account on each platform on the Knox Factor inputs from a
    //    week ago, for the profile card's 'vs prev. week' trend.
    //    Plus the week's accounts on each platform for the guest lock, which
    //    is always judged on the week (the same queries as /api/search, so
    //    BigQuery's result cache usually answers them).
    const [tiktokRows, xRows, tiktokWeekAgoRows, xWeekAgoRows, tiktokWeekRows, xWeekRows] = await Promise.all([
      query<BQAccountRow>(buildAccountsSQL(dashboardId, range)),
      xEnabled ? query<BQAccountRow>(buildXAccountsSQL(dashboardId, range)) : Promise.resolve([] as BQAccountRow[]),
      query<BQAccountRow>(buildAccountsSQL(dashboardId, range, 7)),
      xEnabled ? query<BQAccountRow>(buildXAccountsSQL(dashboardId, range, 7)) : Promise.resolve([] as BQAccountRow[]),
      range === 'week' ? null : query<BQAccountRow>(buildAccountsSQL(dashboardId, 'week')),
      range === 'week' || !xEnabled ? null : query<BQAccountRow>(buildXAccountsSQL(dashboardId, 'week')),
    ]);
    // People also on another index keep their home index's scores (lib/sharedScores.ts)
    const [tiktokAll, xAll] = await Promise.all([
      alignScoresToHome(tenant, range, 'tiktok', transformToPoliticians(tiktokRows, [], tenant.grouping.mode, 'tiktok')),
      alignScoresToHome(tenant, range, 'x',      transformToPoliticians(xRows, [], tenant.grouping.mode, 'x')),
    ]);

    // 2. Who is this? A TikTok handle, an X handle or a person slug.
    const matches = (p: Politician) =>
      p.handle.replace(/^@/, '').toLowerCase() === handle || p.slug === handle;
    const hit = tiktokAll.find(matches) ?? xAll.find(matches);
    if (!hit) {
      return Response.json({ error: `No account found for handle: ${handle}` }, { status: 404 });
    }
    const samePerson = (p: Politician) => hit.personId ? p.personId === hit.personId : p.id === hit.id;
    const tiktokRow = tiktokAll.find(samePerson);
    const xRow      = xAll.find(samePerson);

    // Guests may open only the people the guest leaderboard shows (lib/guestAccess.ts)
    const guestOpen = await guestOpenPeople(
      tenant,
      transformToPoliticians(tiktokWeekRows ?? tiktokRows, [], tenant.grouping.mode, 'tiktok'),
      transformToPoliticians(xWeekRows ?? xRows, [], tenant.grouping.mode, 'x'),
    );
    const locked = !guestOpen.has(personKey(hit));

    const available: SocialPlatform[] = [...(tiktokRow ? ['tiktok' as const] : []), ...(xRow ? ['x' as const] : [])];
    const platform: AccountPlatform =
      requested === 'all' || available.includes(requested) ? requested : 'all';
    const inFilter = (sp: SocialPlatform) => platform === 'all' || platform === sp;

    // 3. The peer set and target for the filter. 'all' merges per person
    //    (lib/platformMerge.ts), so ranks compare people, not accounts.
    const all = platform === 'tiktok' ? tiktokAll : platform === 'x' ? xAll : mergeByPerson(tiktokAll, xAll);
    const politician = all.find(samePerson)!;
    const platformRows = [tiktokRow, xRow].filter((r): r is Politician => !!r && inFilter(r.platform as SocialPlatform));

    // 4. This person's posts in the range and the period before, plus their
    //    latest post date, from each platform in the filter.
    const tiktokHandle = tiktokRow ? sanitiseHandle(tiktokRow.handle) : '';
    const person = { person: hit.personId ?? '' };
    const [tiktokPosts, xPosts, tiktokLast, xLast, snapshots] = await Promise.all([
      tiktokRow && inFilter('tiktok') ? query<BQAccountPagePostRow>(buildAccountPagePostsSQL(dashboardId, tiktokHandle, range)) : [],
      xRow && inFilter('x') ? queryParams<BQAccountPagePostRow>(buildXAccountPagePostsSQL(dashboardId, range), person) : [],
      tiktokRow && inFilter('tiktok') ? query<{ lastPostDate: string | null }>(buildLastPostDateSQL(dashboardId, tiktokHandle)) : [],
      xRow && inFilter('x') ? queryParams<{ lastPostDate: string | null }>(buildXLastPostDateSQL(dashboardId), person) : [],
      followerSnapshots(dashboardId, range, { tiktok: !!tiktokRow && inFilter('tiktok'), x: !!xRow && inFilter('x') }),
    ]);
    const lastPostDate = [tiktokLast[0]?.lastPostDate, xLast[0]?.lastPostDate].filter(Boolean).sort().pop() ?? null;

    const period = buildPeriod(politician, [...tiktokPosts, ...xPosts], platformRows);

    // Followers gained: this person's accounts in the filter, added together
    const ownIds = new Set(platformRows.map(r => String(r.id)));
    const growth = mergeGrowth(snapshots.filter(r => (hit.personId && r.personId === hit.personId) || ownIds.has(String(r.accountId))))[0];
    period.followerGrowth = growth ? { gained: growth.gain, pct: growth.pct, since: growth.since } : null;

    const keyStats = buildKeyStats(politician, all, tenant.grouping.mode, range !== 'lifetime');

    const knoxDeltaVsPrev = knoxTrend(
      { tiktok: tiktokRows, x: xRows },
      { tiktok: tiktokWeekAgoRows, x: xWeekAgoRows },
      platformRows,
      tenant.grouping.mode,
    );

    await Promise.all([
      ...period.posts.map(async (post, i) => {
        period.posts[i] = await signMediaFields(post);
        await signTweetMedia(period.posts[i].tweet);
      }),
      (async () => {
        if (politician.avatarUrl) politician.avatarUrl = await signGcsUrl(politician.avatarUrl);
      })(),
      ...keyStats.flatMap(k => k.neighbours).map(async row => {
        if (row.avatarUrl) row.avatarUrl = await signGcsUrl(row.avatarUrl);
      }),
    ]);

    const body: AccountPageApiResponse = {
      profile:   buildProfile(politician, all, lastPostDate, knoxDeltaVsPrev),
      platforms: available,
      locked,
      keyStats,
      period,
    };

    return Response.json(body, { headers: dataCacheHeaders(tenant) });

  } catch (err: unknown) {
    const { clientDetail, logMessage } = safeErrorDetail(err);
    console.error('[/api/account-page] error:', logMessage);
    return Response.json(
      { error: 'Failed to load account page', detail: clientDetail },
      { status: 500 }
    );
  }
}

/**
 * Knox Factor change vs a week ago for the person behind `ownRows` (their
 * accounts in the platform filter), merged across platforms the same way as
 * the score on the card (lib/platformMerge.ts). It is the change on this
 * index's own scoring, so a person whose score comes from their home index
 * (lib/sharedScores.ts) still gets a fair trend. An account with no followers
 * figure a week ago (newly tracked, or no X snapshot then) is left out of the
 * week-ago score; with none left → no trend.
 */
function knoxTrend(
  now: Record<SocialPlatform, BQAccountRow[]>,
  weekAgo: Record<SocialPlatform, BQAccountRow[]>,
  ownRows: Politician[],
  mode: GroupingMode,
): number | null {
  const scoreOf = (rows: Record<SocialPlatform, BQAccountRow[]>, tracked: (r: BQAccountRow) => boolean) => {
    const mine = ownRows.flatMap(own => {
      const sp = own.platform as SocialPlatform;
      if (!rows[sp].some(r => String(r.id) === String(own.id) && tracked(r))) return [];
      return transformToPoliticians(rows[sp], [], mode, sp).filter(p => String(p.id) === String(own.id));
    });
    return mine.length ? mergeByPerson(mine)[0].scores.knoxFactor : null;
  };
  const after  = scoreOf(now, () => true);
  const before = scoreOf(weekAgo, r => !!r.totalFollowers);
  return after != null && before != null ? after - before : null;
}
