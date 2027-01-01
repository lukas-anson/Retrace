import { Link, useLocation } from 'react-router';
import { useVisualizations } from '../api/useVisualizations';
import styles from './ReadyNotice.module.css';

/** Tells you a visualization is done, on whichever page you went to while it was building. */
export function ReadyNotice() {
  const { builds, markSeen } = useVisualizations();
  const { pathname } = useLocation();
  const ready = Object.entries(builds).flatMap(([key, build]) => {
    const id = Number(key);
    const path = `/attempts/${id}/visualize`;
    return build.status === 'ready' && !build.isSeen && pathname !== path ? [{ id, path, title: build.title }] : [];
  });

  return (
    <div role="status" className={styles.notices}>
      {ready.map(({ id, path, title }) => (
        <div key={id} className={styles.notice}>
          <p className={styles.text}>
            <strong>{title}</strong> is ready to watch
          </p>
          <Link to={path} className={styles.open}>
            Watch it run
          </Link>
          <button type="button" className={styles.dismiss} aria-label="Dismiss" onClick={() => markSeen(id)}>
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
