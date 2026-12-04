/**
 * lib/benchmarkSql.ts
 * --------------------
 * The SELECT columns behind every box-and-whisker benchmark, shared by the
 * TikTok and X queries so both return the same row shape (BQBenchmarkRow in
 * app/api/benchmarks+api.ts).
 *
 * One job: build the distribution columns for views and an engagement %.
 */

/** Fewest posts a person needs before their own posts make the benchmark.
 *  Below this the quartiles swing too much, so the dataset is used instead. */
export const MIN_PERSON_POSTS = 10;

/** min, p25, median, mean, p75, max for views and `engPct`, plus the post count. */
export function benchmarkColumns(engPct: string): string {
  const q = (expr: string, i: number) => `APPROX_QUANTILES(${expr}, 4)[OFFSET(${i})]`;
  return `
    COUNT(*)          AS n,
    ${q('views', 0)}  AS views_min,
    ${q('views', 1)}  AS views_p25,
    ${q('views', 2)}  AS views_median,
    AVG(views)        AS views_mean,
    ${q('views', 3)}  AS views_p75,
    ${q('views', 4)}  AS views_max,
    ${q(engPct, 0)}   AS eng_min,
    ${q(engPct, 1)}   AS eng_p25,
    ${q(engPct, 2)}   AS eng_median,
    AVG(${engPct})    AS eng_mean,
    ${q(engPct, 3)}   AS eng_p75,
    ${q(engPct, 4)}   AS eng_max`;
}
