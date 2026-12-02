#!/usr/bin/env node
/**
 * scripts/check-sticky-filters.mjs
 * ---------------------------------
 * The dashboard's sticky filter bar rules (lib/stickyFilters.ts): scroll
 * direction with jitter, when the bar shows on desktop and on mobile, and the
 * filter sheet's 'Reset (n)' count. Pure.
 *
 * Run: npm run check:sticky
 */

import { trackScroll, stickyBarVisible, changedFilterCount, SCROLL_JITTER_PX } from '../lib/stickyFilters.ts';

let failures = 0;
const ok   = (m) => console.log(`  ✓ ${m}`);
const fail = (m) => { failures++; console.error(`  ✗ ${m}`); };
const is   = (a, b, m) => (JSON.stringify(a) === JSON.stringify(b) ? ok(m) : fail(`${m} — got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`));

console.log('Scroll direction');
const start = { y: 100, direction: 'down' };
is(trackScroll(start, 100 + SCROLL_JITTER_PX - 1), start, 'a move under the jitter keeps the track');
is(trackScroll(start, 100 - SCROLL_JITTER_PX), { y: 100 - SCROLL_JITTER_PX, direction: 'up' }, 'moving up flips to up');
is(trackScroll({ y: 100, direction: 'up' }, 140), { y: 140, direction: 'down' }, 'moving down flips to down');
// Slow scrolling: many small steps still add up past the jitter
let t = { y: 0, direction: 'up' };
for (let y = 0; y <= 20; y += 2) t = trackScroll(t, y);
is(t.direction, 'down', 'slow steps add up to a direction change');

console.log('Bar visibility');
const at = (y, direction, onScrollUpOnly) => stickyBarVisible({ y, controlsBottom: 500, direction, onScrollUpOnly });
is(stickyBarVisible({ y: 900, controlsBottom: null, direction: 'up', onScrollUpOnly: false }), false, 'hidden until the controls are measured');
is(at(499, 'down', false), false, 'desktop: hidden while the page controls are in view');
is(at(500, 'down', false), true,  'desktop: shown once they scroll out, scrolling down');
is(at(900, 'up', false),   true,  'desktop: shown scrolling up');
is(at(900, 'down', true),  false, 'mobile: hidden scrolling down');
is(at(900, 'up', true),    true,  'mobile: shown scrolling up');
is(at(300, 'up', true),    false, 'mobile: hidden back at the page controls');

console.log('Reset count');
const defaults = { range: 'week', platform: 'all', sortKey: 'knoxFactor' };
is(changedFilterCount(defaults, defaults), 0, 'defaults count 0');
is(changedFilterCount({ ...defaults, sortKey: 'views' }, defaults), 1, 'one change counts 1');
is(changedFilterCount({ range: 'yesterday', platform: 'x', sortKey: 'views' }, defaults), 3, 'every change counts');

if (failures) { console.error(`\n${failures} failed`); process.exit(1); }
console.log('\nAll sticky filter checks passed');
