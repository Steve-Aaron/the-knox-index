/**
 * lib/guestAccess.ts
 * -------------------
 * Who a guest may open: the people in the guest leaderboard's default view.
 * That view is the week, all the tenant's platforms merged per person (with
 * home-index scores, lib/sharedScores.ts), accounts that posted in range,
 * top GUEST_OPEN_ROWS by Knox Factor (data/leaderboard.ts guestOpenIds).
 *
 * The header search and the account page both lock by this, so a person the
 * leaderboard shows a guest is open everywhere, and nobody else is.
 * Server-side only.
 *
 * One job: the guest-open set.
 */

import { alignScoresToHome } from '@/lib/sharedScores';
import { mergeByPerson } from '@/lib/platformMerge';
import { guestOpenIds } from '@/data/leaderboard';
import type { TenantConfig } from '@/lib/tenants';
import type { Politician } from '@/data/types';

/** One key per person across platforms; an unlinked account stands alone. */
export const personKey = (p: Politician): string => p.personId ?? String(p.id);

/** personKeys of the people a guest may open, from the week's account rows. */
export async function guestOpenPeople(
  tenant: TenantConfig,
  tiktokWeek: Politician[],
  xWeek: Politician[],
): Promise<Set<string>> {
  const [tiktok, x] = await Promise.all([
    alignScoresToHome(tenant, 'week', 'tiktok', tiktokWeek),
    alignScoresToHome(tenant, 'week', 'x', xWeek),
  ]);
  const people = mergeByPerson(tiktok, x);
  const open = guestOpenIds(people);
  return new Set(people.filter(p => open.has(p.id)).map(personKey));
}
