import { useEffect, useState } from 'react';
import { getAttempt, openHint, type Attempt } from './attempts';

export function useAttempt(id: string) {
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [hasError, setHasError] = useState(false);
  const [isOpeningHint, setIsOpeningHint] = useState(false);
  const [hasHintError, setHasHintError] = useState(false);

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

  const openNextHint = async () => {
    if (!attempt || isOpeningHint) return;

    setIsOpeningHint(true);
    setHasHintError(false);

    try {
      const nextLevel = attempt.opened_hints.length + 1;
      setAttempt(await openHint(attempt.id, nextLevel));
    } catch {
      setHasHintError(true);
    } finally {
      setIsOpeningHint(false);
    }
  };
  return { attempt, hasError, isOpeningHint, hasHintError, openNextHint };
}
