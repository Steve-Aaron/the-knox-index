/**
 * lib/search.ts
 * --------------
 * The header search: the index shape /api/search returns, and the matcher the
 * client runs over it on every keystroke. Isomorphic — no server imports.
 *
 * The index is the whole tenant's searchable set (a few hundred rows), so it
 * is fetched once and filtered locally instead of querying per keystroke.
 *
 * One job: turn a query into the ranked hits the dropdown shows.
 */

import type { GroupKey } from '@/theme/colors';

/** One searchable account. */
export interface SearchPerson {
  id:             string;
  name:           string;
  /** metadata.person.slug (else the handle) — the /account/<slug> route segment. */
  slug:           string;
  /** The person's bare handles on every platform, no '@'. */
  handles:        string[];
  /**
   * The merged row's bare handle. Unused by this client: kept only for tabs
   * still running the bundle that matched on it (it throws without it).
   * Remove once that bundle is gone, a day or so after this ships.
   */
  handle:         string;
  groupKey:       GroupKey;
  /** Always the real party, whatever the tenant groups by. */
  partyLabel:     string;
  avatarInitials: string;
  avatarUrl?:     string;
  /** Outside the guest leaderboard's top 5 — opens only for signed-in users. */
  locked:         boolean;
}

/** One searchable group: a party on The Knox Index, a region on World Leaders. */
export interface SearchGroup {
  key:   GroupKey;
  label: string;
}

export interface SearchIndex {
  people: SearchPerson[];
  groups: SearchGroup[];
}

export type SearchHit =
  | { type: 'person'; person: SearchPerson }
  | { type: 'group';  group:  SearchGroup };

/** Most hits the dropdown shows. */
const LIMIT = 5;

/** Lowercase and strip accents, so 'sinn fein' finds 'Sinn Féin'. */
function fold(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/**
 * How well `text` matches the folded query `q`: 3 = starts with it, 2 = a
 * word starts with it, 1 = contains it, 0 = no match.
 */
function matchScore(text: string, q: string): number {
  const t = fold(text);
  if (t.startsWith(q)) return 3;
  if (t.split(/[\s\-_.']+/).some(w => w.startsWith(q))) return 2;
  return t.includes(q) ? 1 : 0;
}

/**
 * Ranked hits for `query`: best match first, groups before people on a tie
 * (there are few groups, so an exact party name should not be buried under
 * its members), then alphabetical. Empty query → no hits.
 */
export function searchIndex(index: SearchIndex, query: string): SearchHit[] {
  const q = fold(query.trim()).replace(/^@+/, '');
  if (!q) return [];

  const scored: { hit: SearchHit; score: number; label: string; tie: number }[] = [];

  for (const group of index.groups) {
    const score = matchScore(group.label, q);
    if (score) scored.push({ hit: { type: 'group', group }, score, label: group.label, tie: 0 });
  }
  for (const person of index.people) {
    const score = Math.max(matchScore(person.name, q), ...person.handles.map(h => matchScore(h, q)));
    if (score) scored.push({ hit: { type: 'person', person }, score, label: person.name, tie: 1 });
  }

  return scored
    .sort((a, b) => b.score - a.score || a.tie - b.tie || a.label.localeCompare(b.label))
    .slice(0, LIMIT)
    .map(s => s.hit);
}
