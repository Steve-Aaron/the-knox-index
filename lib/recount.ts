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

/** One Recount in the player's queue: its name in /recount/<name> and the MP's name. */
export interface RecountItem { key: string; label: string }

interface PlayerState { queue: RecountItem[]; index: number }

let player: PlayerState | null = null;
const subscribers = new Set<() => void>();
const notify = () => subscribers.forEach(f => f());

const WATCHED_KEY = 'tki_recount_watched';
let watched: Set<string> = new Set();
try { if (typeof localStorage !== 'undefined') watched = new Set(JSON.parse(localStorage.getItem(WATCHED_KEY) || '[]')); } catch { /* private mode */ }
function markWatched(key: string) {
  if (watched.has(key)) return;
  watched = new Set(watched).add(key);
  try { localStorage.setItem(WATCHED_KEY, JSON.stringify([...watched])); } catch { /* private mode */ }
}

/** Open one Recount, or a queue of them (stories) starting at `index`. */
export function openRecount(name: string | RecountItem[], index = 0) {
  const queue = typeof name === 'string' ? [{ key: name, label: '' }] : name;
  if (!queue.length) return;
  player = { queue, index: Math.max(0, Math.min(queue.length - 1, index)) };
  markWatched(queue[player.index].key);
  notify();
}
export function stepRecount(dir: 1 | -1) {
  if (!player) return;
  const i = player.index + dir;
  if (i < 0 || i >= player.queue.length) { if (dir > 0) closeRecount(); return; }
  player = { ...player, index: i };
  markWatched(player.queue[i].key);
  notify();
}
export function closeRecount() { player = null; notify(); }

const subscribe = (cb: () => void) => { subscribers.add(cb); return () => { subscribers.delete(cb); }; };

/** The player's queue and position, or null when closed. */
export function useRecountPlayer(): PlayerState | null {
  return useSyncExternalStore(subscribe, () => player, () => null);
}
/** Recounts this browser has opened (stories turn grey once watched). */
export function useRecountWatched(): Set<string> {
  return useSyncExternalStore(subscribe, () => watched, () => watched);
}
