import { useEffect, useState } from 'react';
import { listAttempts, type AttemptSummary } from './attempts';

export function useAttempts() {
  const [attempts, setAttempts] = useState<AttemptSummary[] | null>(null);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let isCanceled = false;
    listAttempts().then(
      (loaded) => !isCanceled && setAttempts(loaded),
      () => !isCanceled && setHasError(true),
    );
    return () => {
      isCanceled = true;
    };
  }, []);

  return { attempts, hasError };
}
