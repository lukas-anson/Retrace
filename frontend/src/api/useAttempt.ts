import { useEffect, useState } from 'react';
import { getAttempt, type Attempt } from './attempts';

export function useAttempt(id: string) {
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let isCanceled = false;

    const load = async () => {
      try {
        const loaded = await getAttempt(id);
        if (!isCanceled) setAttempt(loaded);
      } catch {
        if (!isCanceled) setHasError(true);
      }
    };
    load();
    return () => {
      isCanceled = true;
    };
  }, [id]);
  return { attempt, hasError };
}
