"use client";

import { useCallback, useEffect, useState } from "react";

export interface Resource<T> {
  data: T | undefined;
  error: Error | undefined;
  loading: boolean;
  reload: () => void;
}

/** Minimal client fetch hook. `fetcher` must be stable (module-level or useCallback). */
export function useResource<T>(fetcher: () => Promise<T>, refreshMs?: number): Resource<T> {
  const [state, setState] = useState<{ data?: T; error?: Error; done: boolean }>({ done: false });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetcher()
      .then((data) => !cancelled && setState({ data, done: true }))
      .catch(
        (e: unknown) =>
          !cancelled && setState({ error: e instanceof Error ? e : new Error(String(e)), done: true }),
      );
    return () => {
      cancelled = true;
    };
  }, [fetcher, tick]);

  useEffect(() => {
    if (!refreshMs) return;
    const id = setInterval(() => setTick((n) => n + 1), refreshMs);
    return () => clearInterval(id);
  }, [refreshMs]);

  const reload = useCallback(() => setTick((n) => n + 1), []);
  return { data: state.data, error: state.error, loading: !state.done, reload };
}
