import { useEffect, useState, useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import { router } from 'expo-router';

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

// ── Opening a Recount ─────────────────────────────────────────────────────────
//
// There is ONE Recount page per MP: /recount/<name> (app/recount/[name].tsx,
// which shows the static Recount in public/recount/). A QR code opens it on its
// own. The home page's stories row opens the same address but first leaves the
// row's order in this tab's sessionStorage, so the page shows previous / next /
// close only for people who came from the site (a QR code opens a fresh tab
// with nothing stored). The address stays clean: /recount/<name>.

/** Knox brand gradient, as on the Recount pages. */
export const KNOX_GRADIENT = ['#FF9363', '#F67374', '#E83C91', '#933A89', '#553984'] as const;

const QUEUE_KEY = 'tki_recount_queue';
const WATCHED_KEY = 'tki_recount_watched';

const subscribers = new Set<() => void>();
const subscribe = (cb: () => void) => { subscribers.add(cb); return () => { subscribers.delete(cb); }; };

let watched: Set<string> = new Set();
try { if (typeof localStorage !== 'undefined') watched = new Set(JSON.parse(localStorage.getItem(WATCHED_KEY) || '[]')); } catch { /* private mode */ }

export function markWatched(key: string) {
  if (watched.has(key)) return;
  watched = new Set(watched).add(key);
  try { localStorage.setItem(WATCHED_KEY, JSON.stringify([...watched])); } catch { /* private mode */ }
  subscribers.forEach(f => f());
}

/** Recounts this browser has opened (stories turn grey once watched). */
export function useRecountWatched(): Set<string> {
  return useSyncExternalStore(subscribe, () => watched, () => watched);
}

export const recountHref = (key: string) => `/recount/${encodeURIComponent(key)}`;

/** From the stories row: remember the row's order, then go to that MP's Recount page. */
export function openRecount(keys: string[], index: number) {
  try { sessionStorage.setItem(QUEUE_KEY, JSON.stringify(keys)); } catch { /* private mode */ }
  markWatched(keys[index]);
  router.push(recountHref(keys[index]) as any);
}

/** The stories row's order, if the visitor came from the site in this tab. */
export function readRecountQueue(): string[] {
  try { return JSON.parse(sessionStorage.getItem(QUEUE_KEY) || '[]'); } catch { return []; }
}

/** Leaving the Recount for the site: forget the row, so a later QR or shared link in this tab shows no bar. */
export function clearRecountQueue() {
  try { sessionStorage.removeItem(QUEUE_KEY); } catch { /* private mode */ }
}
