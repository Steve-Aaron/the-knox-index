import { useEffect, useState } from 'react';
import { fetchWithRetry } from '@/data/fetchWithRetry';
import { useBenchmarks } from '@/data/useBenchmarks';
import type { AccountPlatform, TimeRange } from '@/data/account/types';
import type { AffiliationPageApiResponse, AffiliationPageData } from './types';

export interface AffiliationPageState {
  data:     AffiliationPageData | null;
  loading:  boolean;
  error:    string | null;
  notFound: boolean;
}

const cache = new Map<string, AffiliationPageApiResponse>();

export function useAffiliationPage(
  group: string | undefined,
  range: TimeRange,
  platform: AccountPlatform,
): AffiliationPageState {
  const { byPlatform } = useBenchmarks();
  const [body, setBody] = useState<AffiliationPageApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!group) {
      setLoading(false);
      setNotFound(true);
      return;
    }
    const params = new URLSearchParams({ group, range, platform });
    const cached = cache.get(params.toString());
    if (cached) {
      setNotFound(false);
      setBody(cached);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchWithRetry(`/api/affiliation-page?${params.toString()}`)
      .then(res => res.json() as Promise<AffiliationPageApiResponse>)
      .then(next => {
        cache.set(params.toString(), next);
        if (!cancelled) { setNotFound(false); setBody(next); }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof Error && err.message === 'HTTP 404') {
          setNotFound(true);
          setBody(null);
        } else {
          setError(err instanceof Error ? err.message : 'Failed to load affiliation');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [group, range, platform]);

  return {
    data: body ? { ...body, postBenchmarksByPlatform: byPlatform } : null,
    loading,
    error,
    notFound,
  };
}
