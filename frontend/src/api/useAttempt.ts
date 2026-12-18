import { useCallback, useEffect, useState } from 'react';
import { useApi } from './client';
import type { Attempt } from './types';

export const POLL_INTERVAL_MS = 1500;

/**
 * Loads an attempt and keeps it fresh while any visualization is building.
 * Polling (rather than WebSockets) is enough for one local user and needs no
 * extra server machinery: it stops as soon as nothing is building.
 */
export function useAttempt(attemptId: string) {
  const api = useApi();
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let isCancelled = false;
    api.getAttempt(attemptId).then(
      (loaded) => !isCancelled && setAttempt(loaded),
      (failure: Error) => !isCancelled && setError(failure),
    );
    return () => {
      isCancelled = true;
    };
  }, [api, attemptId]);

  const isAnyBuilding = attempt?.tests.some((test) => test.visualization === 'building') ?? false;

  useEffect(() => {
    if (!isAnyBuilding) return;
    const timer = setInterval(() => {
      api.getAttempt(attemptId).then(setAttempt, setError);
    }, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [api, attemptId, isAnyBuilding]);

  /** Runs a mutation and adopts the attempt it returns. */
  const update = useCallback((mutation: Promise<Attempt>) => mutation.then(setAttempt, setError), []);

  return { attempt, error, update };
}
