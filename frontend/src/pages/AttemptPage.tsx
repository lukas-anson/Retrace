import { useParams } from 'react-router';
import { useAttempt } from '../api/useAttempt';
import { CoachPanel } from '../components/CoachPanel';
import { CodeView } from '../components/CodeView';
import { TestResult } from '../components/TestResult';
import styles from './AttemptPage.module.css';

export function AttemptPage() {
  const { attemptId = '' } = useParams();
  const { attempt, hasError, isOpeningHint, hasHintError, openNextHint } = useAttempt(attemptId);

  if (hasError) return <main className={styles.message}>Couldn’t load this attempt.</main>;
  if (!attempt) return <main className={styles.message} aria-busy="true" />;

  return (
    <main className={styles.page}>
      <div className={styles.work}>
        <h1 className={styles.heading}>Attempt {attempt.id}</h1>
        <section className={styles.card} aria-label="Your code">
          <div className={styles.cardHeader}>
            <span>solution.py</span>
            <span>Python 3</span>
          </div>
          <CodeView code={attempt.code} />
        </section>
        <TestResult attempt={attempt} />
      </div>

      <CoachPanel
        key={attempt.id}
        attemptId={attempt.id}
        hints={attempt.opened_hints}
        savedMessages={attempt.messages}
        isOpeningHint={isOpeningHint}
        hasHintError={hasHintError}
        onOpenNextHint={openNextHint}
      />
    </main>
  );
}
