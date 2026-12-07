#!/usr/bin/env node
/**
 * scripts/recount-split.mjs
 * --------------------------
 * Turns the Recount 2026 data in public/recount/data (pairs of MPs per file,
 * every photo and video embedded as base64, plus a 2 MB faces.json) into a
 * layout built for load speed, ready to upload to Cloud Storage.
 *
 *   recount-build/<version>/people/<urlSlug>.json   one MP, text and numbers only (about 20 KB)
 *   recount-build/<version>/media/<hash>.<ext>      every photo and video as a real file, named by content
 *   recount-build/<version>/lookup.json             any accepted name (slug, url slug, person id) → url slug
 *   recount-build/<version>/manifest.json           version, counts and sizes
 *
 * Media paths in the JSON are relative ('media/…'); the page resolves them
 * against its data address. Leaderboard faces are written into each board, so
 * faces.json is no longer needed. Media files are named by their content, so
 * they can be cached for a year; the JSON is overwritten on each refresh and
 * cached for 5 minutes (see scripts/recount-publish.sh, which runs this).
 *
 *   node scripts/recount-split.mjs [folder]     (default v1)
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const SRC     = 'public/recount/data';
const VERSION = process.argv[2] || 'v1';
const OUT     = join('recount-build', VERSION);
const EXT     = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'video/mp4': 'mp4' };

mkdirSync(join(OUT, 'people'), { recursive: true });
mkdirSync(join(OUT, 'media'),  { recursive: true });

const readJson = f => JSON.parse(readFileSync(join(SRC, f), 'utf8'));
const index  = readJson('index.json');
const faces  = readJson('faces.json');
const lookup = readJson('lookup.json');

const media = new Map(); // name → bytes, every file this version uses
/** Write one data: URI as a content-named file and return its relative path. */
function toFile(uri) {
  const m = /^data:([^;,]+);base64,(.*)$/s.exec(uri);
  if (!m) return uri;
  const ext = EXT[m[1]];
  if (!ext) throw new Error(`Unknown media type ${m[1]}`);
  const buf  = Buffer.from(m[2], 'base64');
  const name = `${createHash('sha256').update(buf).digest('hex').slice(0, 20)}.${ext}`;
  const path = join(OUT, 'media', name);
  if (!existsSync(path)) writeFileSync(path, buf);
  media.set(name, buf.length);
  return `media/${name}`;
}

/** Every embedded data: URI anywhere in the object becomes a file path. */
function externalise(o) {
  if (typeof o === 'string') return o.startsWith('data:') ? toFile(o) : o;
  if (Array.isArray(o)) return o.map(externalise);
  if (o && typeof o === 'object') return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, externalise(v)]));
  return o;
}

const withFaces = board => (board || []).map(r => ({ ...r, img: r.img || faces[r.pid] || '' }));

const files = new Map();
const urlSlugs = new Set();
let peopleBytes = 0, largest = { slug: '', bytes: 0 };

for (const e of index) {
  if (!files.has(e.file)) files.set(e.file, JSON.parse(readFileSync(join('public/recount', e.file), 'utf8')));
  const d = files.get(e.file);
  const m = d.slug ? d : d[e.slug];
  if (!m) throw new Error(`No data for ${e.slug} in ${e.file}`);
  if (e.job) m.job = e.job;
  if (e.urlSlug) m.urlSlug = e.urlSlug;
  m.leaderboard = withFaces(m.leaderboard);
  (m.groups || []).forEach(g => { g.board = withFaces(g.board); });
  if (m.bestGroup) m.bestGroup.board = withFaces(m.bestGroup.board);

  const json = JSON.stringify(externalise(m));
  writeFileSync(join(OUT, 'people', `${m.urlSlug}.json`), json);
  urlSlugs.add(m.urlSlug);
  peopleBytes += json.length;
  if (json.length > largest.bytes) largest = { slug: m.urlSlug, bytes: json.length };
}

// only names that lead to a written MP; the first MP is the fallback for unknown names
const slim = Object.fromEntries(Object.entries(lookup).filter(([, v]) => urlSlugs.has(v)));
const fallback = urlSlugs.has(index[0].urlSlug) ? index[0].urlSlug : [...urlSlugs][0];
writeFileSync(join(OUT, 'lookup.json'), JSON.stringify({ fallback, names: slim }));

const manifest = {
  version: VERSION,
  builtAt: new Date().toISOString(),
  people: urlSlugs.size,
  peopleAvgKB: Math.round(peopleBytes / urlSlugs.size / 1000),
  largestPerson: largest,
  mediaFiles: media.size, mediaMB: +([...media.values()].reduce((a, b) => a + b, 0) / 1e6).toFixed(1),
  lookupKB: Math.round(JSON.stringify(slim).length / 1000),
};
writeFileSync(join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2));
console.log(manifest);
