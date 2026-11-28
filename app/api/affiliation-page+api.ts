
import { query, queryParams } from '@/lib/bigquery';
import { guardTenant } from '@/lib/tenantGuard';
import { signMediaFields, signGcsUrl } from '@/lib/gcs';
import { safeErrorDetail } from '@/lib/errors';
import { dataCacheHeaders } from '@/lib/cacheHeaders';
import { transformToPoliticians } from '@/data/transformers';
import { parseRange, sanitiseHandle, buildAccountsSQL, buildGroupPagePostsSQL } from '@/lib/bqQueries';
import { buildXAccountsSQL, buildXGroupPagePostsSQL } from '@/lib/xQueries';
import type { BQAccountPagePostRow } from '@/lib/accountPage';
import {
  buildGroupPeriod,
  buildGroupStandings,
  groupKnoxFactor,
  pickLeader,
  sanitiseGroupKey,
  type PostAuthor,
} from '@/lib/affiliationPage';
import type { BQAccountRow } from '@/data/transformers';
import type { AccountPlatform, SocialPlatform } from '@/data/account/types';
import type { AffiliationPageApiResponse } from '@/data/affiliation/types';
import { groupDisplayLabel } from '@/data/grouping';
import { mergeByPerson } from '@/lib/platformMerge';
import { alignScoresToHome } from '@/lib/sharedScores';
import { parsePlatformFilter } from '@/lib/platforms';
import { signTweetMedia } from '@/lib/xPosts';
import { followerSnapshots, mergeByPerson as mergeGrowth } from '@/lib/followerGrowth';
import type { Politician } from '@/data/types';

export async function GET(request: Request): Promise<Response> {
  const { tenant, denied } = await guardTenant(request);
  if (denied) return denied;
  const dashboardId = tenant.dashboardId;
  const mode = tenant.grouping.mode;

  const params = new URL(request.url).searchParams;
  const group  = sanitiseGroupKey(params.get('group') ?? '');
  const range  = parseRange(params.get('range'), 'week');
  const requested: AccountPlatform = parsePlatformFilter(params.get('platform'));
  const xEnabled = (tenant.platforms ?? []).includes('x');

  if (!group) {
    return Response.json({ error: 'Missing group parameter' }, { status: 400 });
  }

  try {
    const [tiktokRows, xRows, tiktokWeekAgoRows] = await Promise.all([
      query<BQAccountRow>(buildAccountsSQL(dashboardId, range)),
      xEnabled ? query<BQAccountRow>(buildXAccountsSQL(dashboardId, range)) : Promise.resolve([] as BQAccountRow[]),
      query<BQAccountRow>(buildAccountsSQL(dashboardId, range, 7)),
    ]);
    const [tiktokAll, xAll] = await Promise.all([
      alignScoresToHome(tenant, range, 'tiktok', transformToPoliticians(tiktokRows, [], mode, 'tiktok')),
      alignScoresToHome(tenant, range, 'x',      transformToPoliticians(xRows, [], mode, 'x')),
    ]);

    const inGroup = (p: Politician) => p.groupKey === group;
    const tiktokGroup = tiktokAll.filter(inGroup);
    const xGroup      = xAll.filter(inGroup);
    const available: SocialPlatform[] = [...(tiktokGroup.length ? ['tiktok' as const] : []), ...(xGroup.length ? ['x' as const] : [])];
    if (available.length === 0) {
      return Response.json({ error: `No group found: ${group}` }, { status: 404 });
    }
    const platform: AccountPlatform =
      requested === 'all' || available.includes(requested) ? requested : 'all';
    const inFilter = (sp: SocialPlatform) => platform === 'all' || platform === sp;

    const all = platform === 'tiktok' ? tiktokAll : platform === 'x' ? xAll : mergeByPerson(tiktokAll, xAll);
    const members = all.filter(inGroup);
    const platformRows = [...(inFilter('tiktok') ? tiktokGroup : []), ...(inFilter('x') ? xGroup : [])];

    const handles = tiktokGroup.map(p => sanitiseHandle(p.handle)).filter(Boolean);
    const persons = [...new Set(xGroup.map(p => p.personId).filter((id): id is string => !!id))];
    const [tiktokPosts, xPosts, snapshots] = await Promise.all([
      inFilter('tiktok') && handles.length ? query<BQAccountPagePostRow>(buildGroupPagePostsSQL(dashboardId, handles, range)) : [],
      inFilter('x') && persons.length ? queryParams<BQAccountPagePostRow>(buildXGroupPagePostsSQL(dashboardId, range), { persons }) : [],
      followerSnapshots(dashboardId, range, { tiktok: inFilter('tiktok') && tiktokGroup.length > 0, x: inFilter('x') && xGroup.length > 0 }),
    ]);

    const tiktokByHandle = new Map(tiktokGroup.map(p => [sanitiseHandle(p.handle), p]));
    const xByPerson      = new Map(xGroup.map(p => [p.personId ?? '', p]));
    const memberByPerson = new Map(members.filter(m => m.personId).map(m => [m.personId!, m]));
    const memberById     = new Map(members.map(m => [m.id, m]));
    const memberFor = (row: Politician) =>
      (row.personId ? memberByPerson.get(row.personId) : memberById.get(row.id)) ?? row;
    const authorOf = (row: BQAccountPagePostRow): PostAuthor | undefined => {
      const platformRow = row.platform === 'x'
        ? xByPerson.get(row.personId ?? '')
        : tiktokByHandle.get(sanitiseHandle(row.profile ?? ''));
      return platformRow ? { platformRow, member: memberFor(platformRow) } : undefined;
    };

    const period = buildGroupPeriod(platformRows, [...tiktokPosts, ...xPosts], authorOf);

    const ownIds    = new Set(platformRows.map(r => String(r.id)));
    const personIds = new Set(platformRows.map(r => r.personId).filter(Boolean));
    const growth = mergeGrowth(snapshots.filter(r => (r.personId && personIds.has(r.personId)) || ownIds.has(String(r.accountId))));
    const start  = growth.reduce((s, g) => s + g.startFollowers, 0);
    const gained = growth.reduce((s, g) => s + g.gain, 0);
    period.followerGrowth = growth.length && start > 0
      ? { gained, pct: gained / start, since: growth.map(g => g.since).sort()[0] }
      : null;

    const standings = buildGroupStandings(group, all, mode, range !== 'lifetime');

    let knoxDeltaVsPrev: number | null = null;
    if (tiktokGroup.length && (platform === 'tiktok' || (platform === 'all' && !xGroup.length))) {
      const tracked = new Set(tiktokWeekAgoRows.filter(r => r.totalFollowers).map(r => String(r.id)));
      const score = (rows: BQAccountRow[]) => transformToPoliticians(rows, [], mode, 'tiktok')
        .filter(p => inGroup(p) && tracked.has(String(p.id)));
      const now = score(tiktokRows);
      const before = score(tiktokWeekAgoRows);
      if (now.length && before.length) knoxDeltaVsPrev = groupKnoxFactor(now) - groupKnoxFactor(before);
    }

    await Promise.all([
      ...period.posts.map(async (post, i) => {
        period.posts[i] = await signMediaFields(post);
        await signTweetMedia(period.posts[i].tweet);
      }),
      ...members.map(async m => {
        if (m.avatarUrl) m.avatarUrl = await signGcsUrl(m.avatarUrl);
      }),
    ]);

    const body: AffiliationPageApiResponse = {
      group: {
        key:         group,
        label:       groupDisplayLabel(mode, group),
        memberCount: members.length,
        knoxFactor:  { score: groupKnoxFactor(members), deltaVsPrev: knoxDeltaVsPrev },
        leader:      pickLeader(members),
      },
      platforms: available,
      standings,
      members,
      period,
    };

    return Response.json(body, { headers: dataCacheHeaders(tenant) });

  } catch (err: unknown) {
    const { clientDetail, logMessage } = safeErrorDetail(err);
    console.error('[/api/affiliation-page] error:', logMessage);
    return Response.json(
      { error: 'Failed to load affiliation page', detail: clientDetail },
      { status: 500 }
    );
  }
}
