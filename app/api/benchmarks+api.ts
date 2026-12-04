/**
 * app/api/benchmarks+api.ts
 * --------------------------
 * Distribution statistics for views and engagement rate, used to render the
 * box-and-whisker plots in the post detail.
 *
 * GET /api/benchmarks
 *   Every post on the dashboard, per platform.
 *   → { benchmarks, byPlatform }
 *
 * GET /api/benchmarks?postId=<id>&platform=tiktok|x
 *   Only the posts by whoever wrote that post (their TikTok profile, or every
 *   X handle linked to the person). Falls back to the platform's dataset when
 *   they have fewer than MIN_PERSON_POSTS posts.
 *   → { benchmarks, scope: 'person' | 'dataset', posts }
 *
 * Metrics:
 *   views      — raw view count per post
 *   engagement — interactions / views × 100
 *
 * Statistics per metric: min, p25, median, mean, p75, max
 */

import { query, queryParams, postWeb } from '@/lib/bigquery';
import { guardTenant } from '@/lib/tenantGuard';
import { buildXBenchmarksSQL, buildXPersonBenchmarksSQL } from '@/lib/xQueries';
import { benchmarkColumns, MIN_PERSON_POSTS } from '@/lib/benchmarkSql';
import { safeErrorDetail } from '@/lib/errors';
import type { PostBenchmarks } from '@/data/types';

interface BQBenchmarkRow {
  n:            number;
  views_min:    number;
  views_p25:    number;
  views_median: number;
  views_mean:   number;
  views_p75:    number;
  views_max:    number;
  eng_min:      number;
  eng_p25:      number;
  eng_median:   number;
  eng_mean:     number;
  eng_p75:      number;
  eng_max:      number;
}

const TIKTOK_ENG_PCT = 'SAFE_DIVIDE(CAST(likes + comments + saves + shares AS FLOAT64), views) * 100';

const BENCHMARKS_SQL = (dashboardId: number) => `
  SELECT ${benchmarkColumns(TIKTOK_ENG_PCT)}
  FROM ${postWeb(dashboardId)}
  WHERE views > 0
`;

/** One TikTok profile's posts: whoever wrote @postId. */
const PERSON_BENCHMARKS_SQL = (dashboardId: number) => `
  WITH web AS ${postWeb(dashboardId)},
  author AS (
    SELECT LTRIM(LOWER(profile), '@') AS handle
    FROM web WHERE CAST(postId AS STRING) = @postId LIMIT 1
  )
  SELECT ${benchmarkColumns(TIKTOK_ENG_PCT)}
  FROM web
  WHERE views > 0 AND LTRIM(LOWER(profile), '@') = (SELECT handle FROM author)
`;

/** Post ids are numeric on both platforms; anything else is refused. */
const POST_ID = /^\d{1,30}$/;

const CACHE = { 'Cache-Control': 'private, max-age=3600, stale-while-revalidate=300' };

export async function GET(request: Request): Promise<Response> {
  const { tenant, denied } = await guardTenant(request);
  if (denied) return denied;

  const params   = new URL(request.url).searchParams;
  const postId   = params.get('postId');
  const platform = params.get('platform') === 'x' ? 'x' : 'tiktok';

  try {
    if (postId !== null) {
      if (!POST_ID.test(postId)) {
        return Response.json({ error: 'Invalid postId' }, { status: 400 });
      }
      return Response.json(await personBenchmarks(tenant.dashboardId, postId, platform), { headers: CACHE });
    }

    const [rows, xRows] = await Promise.all([
      query<BQBenchmarkRow>(BENCHMARKS_SQL(tenant.dashboardId)),
      // Non-essential: a failed X read leaves byPlatform.x null, never a 500.
      query<BQBenchmarkRow>(buildXBenchmarksSQL(tenant.dashboardId)).catch((err: unknown) => {
        console.error('[/api/benchmarks] X benchmarks failed (non-fatal):', safeErrorDetail(err).logMessage);
        return [] as BQBenchmarkRow[];
      }),
    ]);
    const r = rows[0];

    if (!hasPosts(r)) {
      return Response.json({ error: 'No data' }, { status: 404 });
    }

    const benchmarks: PostBenchmarks = toBenchmarks(r);
    // Per platform, so an X post is compared with X posts. `benchmarks` stays
    // TikTok for every existing reader.
    const byPlatform = { tiktok: benchmarks, x: hasPosts(xRows[0]) ? toBenchmarks(xRows[0]) : null };

    return Response.json({ benchmarks, byPlatform }, { headers: CACHE });

  } catch (err: unknown) {
    const { clientDetail, logMessage } = safeErrorDetail(err);
    console.error('[/api/benchmarks] BigQuery error:', logMessage);
    return Response.json({ error: 'Failed to fetch benchmarks', detail: clientDetail }, { status: 500 });
  }
}

/** The author's own distribution, or the platform's when they post too little. */
async function personBenchmarks(dashboardId: number, postId: string, platform: 'tiktok' | 'x') {
  const personSql  = platform === 'x' ? buildXPersonBenchmarksSQL(dashboardId) : PERSON_BENCHMARKS_SQL(dashboardId);
  const [person]   = await queryParams<BQBenchmarkRow>(personSql, { postId });
  const posts      = Number(person?.n ?? 0);

  if (hasPosts(person) && posts >= MIN_PERSON_POSTS) {
    return { benchmarks: toBenchmarks(person), scope: 'person' as const, posts };
  }

  const datasetSql = platform === 'x' ? buildXBenchmarksSQL(dashboardId) : BENCHMARKS_SQL(dashboardId);
  const [dataset]  = await query<BQBenchmarkRow>(datasetSql);
  if (!hasPosts(dataset)) throw new Error('No benchmark data');
  return { benchmarks: toBenchmarks(dataset), scope: 'dataset' as const, posts };
}

/** An aggregate over no rows still returns one row, with nulls; treat it as none. */
function hasPosts(r: BQBenchmarkRow | undefined): r is BQBenchmarkRow {
  return !!r && Number(r.n) > 0 && r.views_median != null && r.eng_median != null;
}

function toBenchmarks(r: BQBenchmarkRow): PostBenchmarks {
    return {
      views: {
        min:    Math.round(r.views_min),
        p25:    Math.round(r.views_p25),
        median: Math.round(r.views_median),
        mean:   Math.round(r.views_mean),
        p75:    Math.round(r.views_p75),
        max:    Math.round(r.views_max),
      },
      engagement: {
        min:    +r.eng_min.toFixed(2),
        p25:    +r.eng_p25.toFixed(2),
        median: +r.eng_median.toFixed(2),
        mean:   +r.eng_mean.toFixed(2),
        p75:    +r.eng_p75.toFixed(2),
        max:    +r.eng_max.toFixed(2),
      },
    };
}
