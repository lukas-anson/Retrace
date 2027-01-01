import type { Attempt } from '../api/attempts';
import styles from './TestResult.module.css';
import { VisualizeButton } from './VisualizeButton';

export function TestResult({ attempt }: { attempt: Attempt }) {
  const { test_input, expected, actual, error } = attempt;
  const hasRun = actual !== null || error !== null;

  return (
    <section className={styles.panel} aria-label="Test">
      <dl className={styles.values}>
        <div className={styles.value}>
          <dt>input</dt>
          <dd>{test_input}</dd>
        </div>
        <div className={styles.value}>
          <dt>expected</dt>
          <dd>{expected}</dd>
        </div>
        {hasRun && (
          <div className={styles.value}>
            <dt>{error === null ? 'got' : 'failed with'}</dt>
            <dd className={styles.actual}>{actual ?? error}</dd>
          </div>
        )}
      </dl>
      {hasRun && <VisualizeButton attempt={attempt} />}
    </section>
  );
}
