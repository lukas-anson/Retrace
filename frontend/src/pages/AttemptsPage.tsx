import { Link } from 'react-router';
import type { AttemptSummary } from '../api/attempts';
import { useAttempts } from '../api/useAttempts';
import styles from './AttemptsPage.module.css';

const DATE_FORMAT = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

function describeHints({ opened_level }: AttemptSummary): string {
  return opened_level === 0 ? 'no hints opened' : `${opened_level} of 3 hints opened`;
}

export function AttemptsPage() {
  const { attempts, hasError } = useAttempts();

  return (
    <main className={styles.page} aria-busy={attempts === null && !hasError}>
      <title>Past attempts · Retrace</title>
      <h1 className={styles.heading}>Past attempts</h1>
      {hasError && <p role="alert">Couldn’t load your attempts. Is the backend running?</p>}
      {attempts?.length === 0 && (
        <p className={styles.empty}>
          Nothing here yet. <Link to="/">Paste a solution you failed</Link> to start.
        </p>
      )}
      {attempts && attempts.length > 0 && (
        <ul className={styles.list}>
          {attempts.map((attempt) => (
            <li key={attempt.id}>
              <Link to={`/attempts/${attempt.id}`} className={styles.attempt}>
                <span className={styles.title}>{attempt.title}</span>
                <span className={styles.score}>{attempt.closeness && `${attempt.closeness.score}% there`}</span>
                <span className={styles.input}>{attempt.test_input}</span>
                <span className={styles.details}>
                  {describeHints(attempt)} · {DATE_FORMAT.format(new Date(attempt.created_at))}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
