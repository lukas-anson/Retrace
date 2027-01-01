import { Link } from 'react-router';
import type { Attempt } from '../api/attempts';
import styles from './TestResult.module.css';

/** The visualization marks the bug, which is what the second hint says. */
const VISUALIZE_LEVEL = 2;

export function TestResult({ attempt }: { attempt: Attempt }) {
  const { id, test_input, expected, actual, error, opened_hints } = attempt;
  const hasRun = actual !== null || error !== null;

  return (
    <section className={styles.panel} aria-labelledby="test-heading">
      <div className={styles.header}>
        <h2 id="test-heading" className={styles.heading}>
          Test
        </h2>
        {opened_hints.length >= VISUALIZE_LEVEL ? (
          <Link to={`/attempts/${id}/visualize`} className={styles.visualize}>
            Visualize →
          </Link>
        ) : (
          hasRun && <span className={styles.locked}>Visualize opens after hint 2</span>
        )}
      </div>
      <dl className={styles.values}>
        <dt>input</dt>
        <dd>{test_input}</dd>
        <dt>expected</dt>
        <dd>{expected}</dd>
        {actual !== null && (
          <>
            <dt>your output</dt>
            <dd>{actual}</dd>
          </>
        )}
        {error !== null && (
          <>
            <dt>error</dt>
            <dd className={styles.error}>{error}</dd>
          </>
        )}
      </dl>
    </section>
  );
}
