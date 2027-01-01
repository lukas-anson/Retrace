import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { createVisualization, type Attempt } from './attempts';
import { VisualizationsContext, type Build } from './useVisualizations';

/** Sits above the pages, so a visualization keeps building while you move between them. */
export function VisualizationsProvider({ children }: { children: ReactNode }) {
  const [builds, setBuilds] = useState<Record<number, Build>>({});
  const startedIds = useRef(new Set<number>());

  const start = useCallback(async ({ id, title }: Pick<Attempt, 'id' | 'title'>) => {
    if (startedIds.current.has(id)) return;
    startedIds.current.add(id);

    const setBuild = (build: Build) => setBuilds((current) => ({ ...current, [id]: build }));
    setBuild({ status: 'building', title });
    try {
      setBuild({ status: 'ready', title, visualization: await createVisualization(id), isSeen: false });
    } catch {
      startedIds.current.delete(id);
      setBuild({ status: 'failed', title });
    }
  }, []);

  const markSeen = useCallback((attemptId: number) => {
    setBuilds((current) => {
      const build = current[attemptId];
      if (build?.status !== 'ready' || build.isSeen) return current;
      return { ...current, [attemptId]: { ...build, isSeen: true } };
    });
  }, []);

  const value = useMemo(() => ({ builds, start, markSeen }), [builds, start, markSeen]);
  return <VisualizationsContext value={value}>{children}</VisualizationsContext>;
}
