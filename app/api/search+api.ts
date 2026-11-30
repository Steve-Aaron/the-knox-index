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
 * `locked` is the guest lock the leaderboard and the account page use
 * (lib/guestAccess.ts): only the guest leaderboard's top people are open.
 * The flag is the same for every caller, so the response stays CDN-cacheable
 * on public tenants; the client ignores it for signed-in users.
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
import { guestOpenPeople, personKey } from '@/lib/guestAccess';
import type { BQAccountRow } from '@/data/transformers';
import type { Politician } from '@/data/types';
import type { SearchIndex, SearchPerson } from '@/lib/search';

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

    const openPeople = await guestOpenPeople(tenant, tiktok, x);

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
      handle:         bareHandle(p),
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
