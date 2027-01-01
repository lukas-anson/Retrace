import { createContext, use } from 'react';
import type { Attempt, Visualization } from './attempts';

export type Build =
  | { status: 'building'; title: string }
  | { status: 'failed'; title: string }
  | { status: 'ready'; title: string; visualization: Visualization; isSeen: boolean };

interface Visualizations {
  builds: Record<number, Build>;
  start: (attempt: Pick<Attempt, 'id' | 'title'>) => void;
  markSeen: (attemptId: number) => void;
}

export const VisualizationsContext = createContext<Visualizations | null>(null);

export function useVisualizations(): Visualizations {
  const visualizations = use(VisualizationsContext);
  if (!visualizations) throw new Error('useVisualizations needs a VisualizationsProvider above it');
  return visualizations;
}
