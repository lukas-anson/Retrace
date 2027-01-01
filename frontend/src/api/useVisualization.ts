import { useState } from 'react';
import { createVisualization, type Visualization } from './attempts';

export function useVisualization(attemptId: number) {
  const [visualization, setVisualization] = useState<Visualization | null>(null);
  const [index, setIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [hasLoadError, setHasLoadError] = useState(false);

  const load = async () => {
    setIsLoading(true);
    setHasLoadError(false);

    try {
      setVisualization(await createVisualization(attemptId));
      setIndex(0);
    } catch {
      setHasLoadError(true);
    } finally {
      setIsLoading(false);
    }
  };

  const lastIndex = visualization ? visualization.steps.length - 1 : 0;

  const moveBy = (change: number) => setIndex((current) => Math.min(Math.max(current + change, 0), lastIndex));

  return {
    visualization,
    index,
    isLoading,
    hasLoadError,
    load,
    goToNext: () => moveBy(1),
    goToPrevious: () => moveBy(-1),
    goToStep: (stepNumber: number) => setIndex(stepNumber - 1),
  };
}
