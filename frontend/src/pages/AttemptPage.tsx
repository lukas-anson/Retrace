import { useParams } from 'react-router';
import { useAttempt } from '../api/useAttempt';
import { ChatPanel } from '../components/ChatPanel';
import { CodeView } from '../components/CodeView';
import { HintPanel } from '../components/HintPanel';
import { VisualizationPanel } from '../components/visualization/VisualizationPanel';
import styles from './AttemptPage.module.css';

export function AttemptPage() {
  const { attemptId = '' } = useParams();
  const { attempt, hasError, isOpeningHint, hasHintError, openNextHint } = useAttempt(attemptId);

  if (hasError) return <main className={styles.page}>Couldn’t load this attempt.</main>;
  if (!attempt) return <main className={styles.page} aria-busy="true" />;

  const hasRun = attempt.actual !== null || attempt.error !== null;

  return (
    <main className={styles.page}>
      <h1 className={styles.heading}>Attempt {attempt.id}</h1>

      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <span>solution.py</span>
          <span>Python 3</span>
        </div>
        <CodeView code={attempt.code} />
        <dl className={styles.test}>
          <div className={styles.testValue}>
            <dt>input</dt>
            <dd>{attempt.test_input}</dd>
          </div>
          <div className={styles.testValue}>
            <dt>expected</dt>
            <dd>{attempt.expected}</dd>
          </div>
          {attempt.actual !== null && (
            <div className={styles.testValue}>
              <dt>your output</dt>
              <dd>{attempt.actual}</dd>
            </div>
          )}
          {attempt.error !== null && (
            <div className={styles.testValue}>
              <dt>error</dt>
              <dd className={styles.error}>{attempt.error}</dd>
            </div>
          )}
        </dl>
      </section>

      {hasRun && (
        <HintPanel
          hints={attempt.opened_hints}
          isOpening={isOpeningHint}
          hasError={hasHintError}
          onOpenNext={openNextHint}
        />
      )}

      {attempt.opened_hints.length >= 2 && (
        <VisualizationPanel key={`visualization-${attempt.id}`} attemptId={attempt.id} code={attempt.code} />
      )}

      {attempt.opened_hints.length > 0 && (
        <ChatPanel key={attempt.id} attemptId={attempt.id} savedMessages={attempt.messages} />
      )}
    </main>
  );
}
