/**
 * app/api/search+api.ts
 * ----------------------
 * GET /api/search → SearchIndex (see lib/search.ts)
 *
 * The searchable set for the header search: every person the tenant gate
 * lets this caller read, on every platform the tenant reads (one row per
 * person, as on the leaderboard), plus the tenant's groups (parties on The
 * Knox Index, regions on World Leaders). The client filters it locally per
 * keystroke.
 *
 * `locked` matches the account page's guest lock: only the people behind the
 * top GUEST_OPEN_ROWS TikTok accounts by Knox Factor over the week (accounts
 * that posted in range) are open to guests. The flag is the same for every
 * caller, so the response stays CDN-cacheable on public tenants; the client
 * ignores it for signed-in users.
 */

import { query } from '@/lib/bigquery';
import { guardTenant } from '@/lib/tenantGuard';
import { dataCacheHeaders } from '@/lib/cacheHeaders';
import { signGcsUrl } from '@/lib/gcs';
import { safeErrorDetail } from '@/lib/errors';
import { transformToPoliticians } from '@/data/transformers';
import { buildAccountsSQL } from '@/lib/bqQueries';
import { buildXAccountsSQL } from '@/lib/xQueries';
import { mergeByPerson } from '@/lib/platformMerge';
import { groupDisplayLabel } from '@/data/grouping';
import { guestOpenIds } from '@/data/leaderboard';
import type { BQAccountRow } from '@/data/transformers';
import type { Politician } from '@/data/types';
import type { SearchIndex, SearchPerson } from '@/lib/search';

/** One key per person across platforms; unlinked accounts stand alone. */
const personKey = (p: Politician) => p.personId ?? p.id;
const bareHandle = (p: Politician) => p.handle.replace(/^@+/, '');

export async function GET(request: Request): Promise<Response> {
  const { tenant, denied } = await guardTenant(request);
  if (denied) return denied;
  const mode = tenant.grouping.mode;
  const xEnabled = (tenant.platforms ?? []).includes('x');

  try {
    const [tiktokRows, xRows] = await Promise.all([
      query<BQAccountRow>(buildAccountsSQL(tenant.dashboardId, 'week')),
      xEnabled ? query<BQAccountRow>(buildXAccountsSQL(tenant.dashboardId, 'week')) : Promise.resolve([] as BQAccountRow[]),
    ]);
    // Scores come from the account rows; posts only feed recentPosts.
    const tiktok = transformToPoliticians(tiktokRows, [], mode, 'tiktok');
    const x      = transformToPoliticians(xRows, [], mode, 'x');

    const openIds    = guestOpenIds(tiktok);
    const openPeople = new Set(tiktok.filter(p => openIds.has(p.id)).map(personKey));

    // A person is found by any of their handles, not just the merged row's
    const handles = new Map<string, Set<string>>();
    for (const p of [...tiktok, ...x]) {
      handles.set(personKey(p), (handles.get(personKey(p)) ?? new Set<string>()).add(bareHandle(p)));
    }

    const politicians = mergeByPerson(tiktok, x);
    const people: SearchPerson[] = await Promise.all(politicians.map(async p => ({
      id:             p.id,
      name:           p.name,
      slug:           p.slug ?? bareHandle(p),
      handles:        [...(handles.get(personKey(p)) ?? [bareHandle(p)])],
      groupKey:       p.groupKey,
      partyLabel:     p.partyLabel,
      avatarInitials: p.avatarInitials,
      avatarUrl:      p.avatarUrl ? await signGcsUrl(p.avatarUrl) : undefined,
      locked:         !openPeople.has(personKey(p)),
    })));

    const groups = [...new Set(politicians.map(p => p.groupKey))]
      .filter(key => key !== 'unknown')
      .map(key => ({ key, label: groupDisplayLabel(mode, key) }));

    const body: SearchIndex = { people, groups };
    return Response.json(body, { headers: dataCacheHeaders(tenant) });
  } catch (err: unknown) {
    const { clientDetail, logMessage } = safeErrorDetail(err);
    console.error('[/api/search] error:', logMessage);
    return Response.json({ error: 'Failed to load search index', detail: clientDetail }, { status: 500 });
  }
}
