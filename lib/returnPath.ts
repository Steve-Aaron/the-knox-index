/**
 * lib/returnPath.ts
 * ------------------
 * Where sign-in sends someone afterwards: the page they asked for, carried
 * as `/login?next=/account/andy-burnham`. The value arrives from the address
 * bar and from the magic-link request body, so only a path on this site is
 * accepted; anything else (another origin, '//host', a scheme) is dropped
 * and the caller falls back to its usual landing page.
 *
 * Used by the client (login page, no-access page) and the server (magic link
 * continue URL). No browser or server APIs here.
 *
 * One job: a safe return address for sign-in.
 */

import type { Href } from 'expo-router';

/** The return path if it is a page on this site, else null. */
export function safeReturnPath(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const path = raw.trim();
  // One leading slash: '//evil.com' and '/\evil.com' are other origins to a browser
  if (!path.startsWith('/') || path.startsWith('//') || path.startsWith('/\\')) return null;
  if (/[\u0000-\u001f]/.test(path)) return null;
  // Back to /login itself would only loop
  if (path === '/login' || path.startsWith('/login?') || path.startsWith('/login/')) return null;
  return path;
}

/** The login page, returning to `returnTo` afterwards when it is a safe path. */
export function loginHref(returnTo?: string | null): Href {
  const next = safeReturnPath(returnTo);
  return (next ? `/login?next=${encodeURIComponent(next)}` : '/login') as Href;
}
