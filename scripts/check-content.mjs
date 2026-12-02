#!/usr/bin/env node
/**
 * scripts/check-content.mjs
 * --------------------------
 * The account page Content card maths (buildContent in lib/accountPage.ts):
 * share of tags, share of views (each post's views split evenly across its
 * tags), the deltas vs the previous period and the order of the slices.
 * Pure, no BigQuery.
 *
 * Run: npm run check:content
 */

import { buildContent } from '../lib/accountPage.ts';

let failures = 0;
const ok   = (m) => console.log(`  ✓ ${m}`);
const fail = (m) => { failures++; console.error(`  ✗ ${m}`); };
const is   = (a, b, m) => (JSON.stringify(a) === JSON.stringify(b) ? ok(m) : fail(`${m} — got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`));
const near = (a, b, m) => (a != null && Math.abs(a - b) < 1e-9 ? ok(m) : fail(`${m} — got ${a}, want ${b}`));

let n = 0;
/** A post with the given styles and views; everything else empty. */
const post = (styles, views, period = 'current') => ({
  postId: `p${++n}`, period, caption: null, videoSummary: null,
  views, likes: 0, comments: 0, shares: 0, saves: 0,
  postDate: null, postUrl: null, coverJpeg: null, videoMp4: null,
  styles, topics: null, platform: 'tiktok', postType: 'Video',
});
const byKey = (slices) => Object.fromEntries(slices.map(s => [s.key, s]));
const sum = (slices) => slices.reduce((s, x) => s + x.share, 0);

// ── Current period ────────────────────────────────────────────────────────────
//   a+b, 1000 views  → a 500, b 500
//   a,     100 views → a 100
//   c,    3000 views → c 3000
//   untagged, 9999   → left out
// Tag uses: a 2, b 1, c 1 (of 4). Split views: a 600, b 500, c 3000 (of 4100).
const current = [
  post(['a', 'b'], 1000),
  post(['a'], 100),
  post(['c'], 3000),
  post(null, 9999),
];
// Previous: a 1 use (of 2), c 1 use; views a 300, c 100 (of 400).
const previous = [
  post(['a'], 300, 'previous'),
  post(['c'], 100, 'previous'),
];

const styles = buildContent(current, previous).styles;
const tags  = byKey(styles.slices.tags);
const views = byKey(styles.slices.views);

console.log('Share of tags');
near(tags.a.share, 2 / 4, 'a holds 2 of 4 tag uses');
near(tags.c.share, 1 / 4, 'c holds 1 of 4 tag uses');
near(sum(styles.slices.tags), 1, 'tag shares add up to 1');
is(styles.slices.tags.map(s => s.key), ['a', 'c', 'b'], 'sorted by share, ties by posts then views');
near(tags.a.deltaPp, (2 / 4 - 1 / 2) * 100, 'delta vs previous share of tags, in pp');
near(tags.b.deltaPp, (1 / 4 - 0) * 100, 'a tag new this period compares with 0');

console.log('Share of views');
near(views.a.share, 600 / 4100, "a post's views are split evenly across its tags");
near(views.b.share, 500 / 4100, 'the other tag of that post gets the other half');
near(views.c.share, 3000 / 4100, 'a single-tag post keeps all its views');
near(sum(styles.slices.views), 1, 'view shares add up to 1 (untagged views left out)');
is(styles.slices.views.map(s => s.key), ['c', 'a', 'b'], 'sorted by share of views');
near(views.a.deltaPp, (600 / 4100 - 300 / 400) * 100, 'delta vs previous share of views, in pp');

console.log('Same slices either way');
is(views.a.posts, tags.a.posts, 'post count does not depend on the measure');
is(views.a.views, 1100, 'views stay whole (not split) for the average');
is(views.a.avgViews, 550, 'avg views per post');
is(styles.taggedPosts, 3, 'tagged posts');
is(styles.untaggedPosts, 1, 'untagged posts');

console.log('Edge cases');
const noPrev = buildContent(current, []).styles;
is(noPrev.slices.views.map(s => s.deltaPp), [null, null, null], 'no previous period → no delta');
const noViews = buildContent([post(['a'], 0), post(['b'], 0)], []).styles;
is(noViews.slices.views.map(s => s.share), [0, 0], 'no views → view shares are 0, not NaN');
const dupe = buildContent([post(['a', 'a', 'b'], 100)], []).styles;
near(byKey(dupe.slices.views).a.share, 0.5, 'a repeated tag counts once when splitting views');

console.log(failures ? `\n✗ ${failures} content check(s) failed\n` : '\n✓ content checks passed\n');
process.exit(failures ? 1 : 0);
