import { useEffect, useState } from 'react';
import { useApi } from '../../api/client';
import type { TestCase, Trace } from '../../api/types';

/**
 * Loads the trace for the selected test once its visualization is ready, and
 * tracks the current step. Switching tests always restarts at step 1: other
 * inputs have a different number of steps, so keeping the index is meaningless.
 */
export function useTracePlayer(attemptId: string, test: TestCase | undefined) {
  const api = useApi();
  const [loaded, setLoaded] = useState<{ testId: string; trace: Trace } | null>(null);
  const [position, setPosition] = useState({ testId: '', index: 0 });

  const testId = test?.id ?? '';
  const isReady = test?.visualization === 'ready';

  useEffect(() => {
    if (!isReady) return;
    let isCancelled = false;
    api.getTrace(attemptId, testId).then((trace) => !isCancelled && setLoaded({ testId, trace }));
    return () => {
      isCancelled = true;
    };
  }, [api, attemptId, testId, isReady]);

  const trace = loaded?.testId === testId ? loaded.trace : null;
  const index = position.testId === testId ? position.index : 0;
  const lastIndex = trace ? trace.steps.length - 1 : 0;
  // Functional update: a held arrow key fires several keydowns before React re-renders,
  // and each must build on the previous one rather than on the index this render saw.
  const moveBy = (delta: number) =>
    setPosition((current) => {
      const from = current.testId === testId ? current.index : 0;
      return { testId, index: Math.max(0, Math.min(lastIndex, from + delta)) };
    });

  return {
    trace,
    index,
    step: trace?.steps[index] ?? null,
    previousStep: trace && index > 0 ? trace.steps[index - 1] : null,
    isFirst: index === 0,
    isLast: index === lastIndex,
    next: () => moveBy(1),
    prev: () => moveBy(-1),
  };
}
