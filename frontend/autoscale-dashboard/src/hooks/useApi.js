import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Runs an API function and tracks loading / error / data.
 *  - First load:  loading = true, data = null
 *  - Polling:     refreshMs > 0 refetches silently and keeps the previous data on screen
 *  - Failures:    error is set; data from earlier successful calls is kept ("stale")
 */
export function useApi(fetcher, { refreshMs = 0, deps = [] } = {}) {
  const [state, setState] = useState({ data: null, error: null, loading: true, updatedAt: null });
  const [refreshing, setRefreshing] = useState(false);
  const fetcherRef = useRef(fetcher);
  const requestId = useRef(0);
  fetcherRef.current = fetcher;

  const load = useCallback(async ({ silent = false } = {}) => {
    const id = ++requestId.current;
    if (silent) setRefreshing(true);
    else setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await fetcherRef.current();
      if (id !== requestId.current) return;
      setState({ data, error: null, loading: false, updatedAt: new Date() });
    } catch (error) {
      if (id !== requestId.current) return;
      setState((s) => ({ ...s, error, loading: false }));
    } finally {
      if (id === requestId.current) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
    return () => {
      requestId.current += 1;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load, ...deps]);

  useEffect(() => {
    if (!refreshMs) return undefined;
    const timer = setInterval(() => {
      if (!document.hidden) load({ silent: true });
    }, refreshMs);
    return () => clearInterval(timer);
  }, [refreshMs, load]);

  const refetch = useCallback((options) => load({ silent: Boolean(options?.silent) }), [load]);

  return { ...state, refreshing, refetch };
}
