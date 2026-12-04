import { useEffect, useState, useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

/**
 * Knox Recount 2026
 * -----------------
 * The Recount pages are static files in public/recount/. This module answers
 * two questions for the rest of the app:
 *   1. Does this politician have a Recount? (lookup by personId or slug → the
 *      Recount name used in /recount/<name>, e.g. 'rupertlowe')
 *   2. Which Recount is open in the full-screen player right now?
 */

type Lookup = Record<string, string>;

let lookup: Lookup | null = null;
let pending: Promise<Lookup> | null = null;

function loadLookup(): Promise<Lookup> {
  if (lookup) return Promise.resolve(lookup);
  if (!pending) {
    pending = fetch('/recount/data/lookup.json')
      .then(r => (r.ok ? r.json() : {}))
      .catch(() => ({}))
      .then((l: Lookup) => (lookup = l));
  }
  return pending;
}

/** The personId/slug → Recount name map, loaded once and shared. Web only. */
export function useRecountLookup(enabled = true): Lookup | null {
  const [l, setL] = useState<Lookup | null>(lookup);
  useEffect(() => {
    if (!enabled || l || Platform.OS !== 'web') return;
    let live = true;
    loadLookup().then(v => { if (live) setL(v); });
    return () => { live = false; };
  }, [enabled, l]);
  return l;
}

/** Recount name for a politician, or undefined when they have no Recount. */
export function recountNameFor(l: Lookup | null, p: { personId?: string; slug?: string }): string | undefined {
  if (!l) return undefined;
  return (p.personId && l[p.personId]) || (p.slug && l[p.slug]) || undefined;
}

// ── Player state ──────────────────────────────────────────────────────────────

let current: string | null = null;
const subscribers = new Set<() => void>();
const notify = () => subscribers.forEach(f => f());

export function openRecount(name: string) { current = name; notify(); }
export function closeRecount() { current = null; notify(); }

/** The Recount open in the player, or null. */
export function useOpenRecount(): string | null {
  return useSyncExternalStore(
    cb => { subscribers.add(cb); return () => { subscribers.delete(cb); }; },
    () => current,
    () => null,
  );
}
