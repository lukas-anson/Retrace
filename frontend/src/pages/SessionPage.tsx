import { useParams } from 'react-router';
import { useApi } from '../api/client';
import { useAttempt } from '../api/useAttempt';
import { CodeView } from '../components/CodeView';
import { CoachPanel } from '../features/session/CoachPanel';
import { TestList } from '../features/session/TestList';
import styles from './SessionPage.module.css';

export function SessionPage() {
  const { attemptId = '' } = useParams();
  const api = useApi();
  const { attempt, error, update } = useAttempt(attemptId);

  if (error) return <main className={styles.message}>Couldn’t load this attempt: {error.message}</main>;
  if (!attempt) return <main className={styles.message} aria-busy="true" />;

  const { problem, closeness, bug } = attempt;

  return (
    <main className={styles.layout}>
      <section aria-labelledby="problem-heading" className={styles.work}>
        <div>
          <div className={styles.eyebrow}>identified from your code</div>
          <h1 id="problem-heading" className={styles.problemTitle}>
            <a href={problem.url}>{problem.title}</a>
          </h1>
          <div className={styles.chips}>
            <span className={`${styles.chip} ${styles.patternChip}`}>{problem.pattern}</span>
            <span className={styles.chip}>{problem.difficulty}</span>
          </div>
        </div>

        <div className={styles.codePanel}>
          <div className={styles.codeHeader}>
            <span>solution.py</span>
            <span title="Closeness = 70% approach + 30% code">
              closeness <strong className={styles.score}>{closeness.total}</strong> · approach {closeness.approach} ·
              code {closeness.code}
            </span>
          </div>
          <CodeView
            code={attempt.code}
            highlightedLine={bug.line}
            tone="mistake"
            annotation={
              <>
                <strong className={styles.errorType}>{bug.errorType}</strong> {bug.explanation}
              </>
            }
          />
        </div>

        <TestList
          attempt={attempt}
          onAdd={(input, expected) => update(api.addTest(attempt.id, input, expected))}
          onRemove={(testId) => update(api.removeTest(attempt.id, testId))}
          onVisualize={(testId) => update(api.requestVisualization(attempt.id, testId))}
        />
      </section>

      <CoachPanel attemptId={attempt.id} />
    </main>
  );
}
