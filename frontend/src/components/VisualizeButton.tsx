import { useEffect } from 'react';
import { Link } from 'react-router';
import type { Attempt } from '../api/attempts';
import { useVisualizations } from '../api/useVisualizations';
import styles from './VisualizeButton.module.css';

export function VisualizeButton({ attempt }: { attempt: Attempt }) {
  const { builds, start } = useVisualizations();
  const { id, title, visualization_status } = attempt;
  const build = builds[id];
  const status = build?.status ?? visualization_status;

  // After a reload, the server may still be working on a build this page doesn't know about.
  useEffect(() => {
    if (visualization_status === 'building') start({ id, title });
  }, [visualization_status, start, id, title]);

  if (status === 'ready') {
    return (
      <Link to={`/attempts/${id}/visualize`} className={styles.ready}>
        Watch it run →
      </Link>
    );
  }
  if (status === 'building') {
    return (
      <span className={styles.building}>
        <span className="spinner" aria-hidden="true" /> Building visualization…
      </span>
    );
  }
  return (
    <span className={styles.start}>
      {status === 'failed' && <span role="alert">Couldn’t visualize this.</span>}
      <button type="button" className={styles.button} onClick={() => start(attempt)}>
        {status === 'failed' ? 'Try again' : 'Visualize'}
      </button>
    </span>
  );
}
