import { useState } from 'react';

/** Keeps the position in a recording, and stops at either end. */
export function usePlayer(stepCount: number) {
  const [index, setIndex] = useState(0);
  const moveBy = (change: number) => setIndex((current) => Math.max(0, Math.min(current + change, stepCount - 1)));

  return {
    index,
    goToNext: () => moveBy(1),
    goToPrevious: () => moveBy(-1),
    goToStep: (stepNumber: number) => setIndex(stepNumber - 1),
  };
}
