/**
 * data/usePostBenchmarks.ts
 * --------------------------
 * The benchmark one post is compared with: the distribution of its author's
 * own posts, from /api/benchmarks?postId=…&platform=….
 *
 * The server falls back to the platform's dataset when the author has too few
 * posts, and says so in `scope`. Until the answer arrives (or if it fails) the
 * caller's dataset benchmarks are shown, labelled 'dataset', so the plots never
 * go blank. Answers are kept per post for the session.
 */
import { useEffect, useState } from 'react';
import type { PostBenchmarks } from './types';
import { fetchWithRetry } from './fetchWithRetry';

/** Whose posts the box and whiskers are drawn from. */
export type BenchmarkScope = 'person' | 'dataset';

export interface PostBenchmarksState {
  benchmarks: PostBenchmarks | undefined;
  scope:      BenchmarkScope;
}

interface PostBenchmarksResponse {
  benchmarks: PostBenchmarks;
  scope:      BenchmarkScope;
}

const cache = new Map<string, Promise<PostBenchmarksResponse>>();

function load(postId: string, platform: 'tiktok' | 'x'): Promise<PostBenchmarksResponse> {
  const key = `${platform}:${postId}`;
  let pending = cache.get(key);
  if (!pending) {
    const qs = new URLSearchParams({ postId, platform }).toString();
    pending = fetchWithRetry(`/api/benchmarks?${qs}`)
      .then(r => r.json() as Promise<Partial<PostBenchmarksResponse>>)
      .then(d => {
        // A server without per-post benchmarks answers with the dataset shape
        // and no scope; that is not this post's answer, so keep the fallback.
        if (!d.benchmarks || (d.scope !== 'person' && d.scope !== 'dataset')) throw new Error('No per-post benchmarks');
        return d as PostBenchmarksResponse;
      });
    // A failure is not kept, so the next open of this post tries again.
    pending.catch(() => cache.delete(key));
    cache.set(key, pending);
  }
  return pending;
}

export function usePostBenchmarks(
  postId:   string,
  platform: 'tiktok' | 'x',
  fallback: PostBenchmarks | undefined,
): PostBenchmarksState {
  const [answer, setAnswer] = useState<{ key: string; data: PostBenchmarksResponse } | null>(null);
  const key = `${platform}:${postId}`;

  useEffect(() => {
    let live = true;
    load(postId, platform)
      .then(data => { if (live) setAnswer({ key, data }); })
      .catch(() => { /* keep showing the dataset fallback */ });
    return () => { live = false; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  // An answer for a different post (the modal moved on) is ignored.
  if (answer && answer.key === key) return answer.data;
  return { benchmarks: fallback, scope: 'dataset' };
}
