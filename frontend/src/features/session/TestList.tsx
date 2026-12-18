import { Link } from 'react-router';
import type { Attempt, TestCase } from '../../api/types';
import { AddTestForm } from '../tests/AddTestForm';
import { formatInput, OUTCOME_ICON, OUTCOME_LABEL, outcomeOf } from '../tests/testCases';
import styles from './TestList.module.css';

interface TestListProps {
  attempt: Attempt;
  onAdd: (input: string, expected: string) => void;
  onRemove: (testId: string) => void;
  onVisualize: (testId: string) => void;
}

function VisualizeAction({
  attemptId,
  test,
  onVisualize,
}: {
  attemptId: string;
  test: TestCase;
  onVisualize: (testId: string) => void;
}) {
  if (test.visualization === 'building') {
    return (
      <span role="status" className={styles.building}>
        <span className="spinner" aria-hidden="true" />
        Building…
      </span>
    );
  }
  if (test.visualization === 'ready') {
    return (
      <Link className={styles.open} to={`/attempts/${attemptId}/tests/${test.id}/visualize`}>
        Open visualization →
      </Link>
    );
  }
  return (
    <button type="button" className={styles.visualize} onClick={() => onVisualize(test.id)}>
      Visualize
    </button>
  );
}

export function TestList({ attempt, onAdd, onRemove, onVisualize }: TestListProps) {
  const failCount = attempt.tests.filter((test) => outcomeOf(test) === 'fail').length;
  const summary =
    attempt.tests.length === 0
      ? 'no tests'
      : failCount === 0
        ? 'none failing'
        : `${failCount} of ${attempt.tests.length} failing`;

  return (
    <section aria-labelledby="tests-heading" className={styles.panel}>
      <div className={styles.header}>
        <h2 id="tests-heading" className={styles.title}>
          Tests
        </h2>
        <span className={styles.summary}>{summary}</span>
      </div>
      <ul className={styles.list}>
        {attempt.tests.map((test) => {
          const outcome = outcomeOf(test);
          return (
            <li key={test.id} className={styles.row} data-outcome={outcome}>
              <span aria-hidden="true" className={styles.icon}>
                {OUTCOME_ICON[outcome]}
              </span>
              <span className="visually-hidden">{OUTCOME_LABEL[outcome]}:</span>
              <span className={styles.input}>{formatInput(test.input)}</span>
              <span className={styles.outcome}>
                {outcome === 'fail'
                  ? `got ${test.got} · expected ${test.expected}`
                  : outcome === 'pass'
                    ? test.got
                    : `${test.got} · no expected`}
              </span>
              <span className={styles.actions}>
                <VisualizeAction attemptId={attempt.id} test={test} onVisualize={onVisualize} />
                <button
                  type="button"
                  className={styles.remove}
                  aria-label={`Remove test ${formatInput(test.input)}`}
                  onClick={() => onRemove(test.id)}
                >
                  ×
                </button>
              </span>
            </li>
          );
        })}
      </ul>
      <AddTestForm submitLabel="Run" onAdd={onAdd} />
    </section>
  );
}
