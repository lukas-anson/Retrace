import { useEffect, useRef, type KeyboardEvent } from 'react';
import { Link, useParams } from 'react-router';
import type { Attempt, Visualization } from '../api/attempts';
import { useAttempt } from '../api/useAttempt';
import { useVisualization } from '../api/useVisualization';
import { CodeView } from '../components/CodeView';
import { ArrayView } from '../components/visualization/ArrayView';
import { CallStack } from '../components/visualization/CallStack';
import { TreeView } from '../components/visualization/TreeView';
import { StepControls } from '../components/visualization/StepControls';
import styles from './VisualizePage.module.css';

export function VisualizePage() {
  const { attemptId = '' } = useParams();
  const { attempt, hasError } = useAttempt(attemptId);

  if (hasError) return <main className={styles.message}>Couldn’t load this attempt.</main>;
  if (!attempt) return <main className={styles.message} aria-busy="true" />;

  return (
    <main className={styles.page}>
      <div>
        <nav aria-label="Breadcrumb" className={styles.breadcrumb}>
          <Link to={`/attempts/${attempt.id}`}>Attempt {attempt.id}</Link> <span aria-hidden="true">/</span>{' '}
          <span aria-current="page">Visualize</span>
        </nav>
        <h1 className={styles.heading}>Watch your code run</h1>
      </div>
      {attempt.opened_hints.length < 2 ? (
        <p className={styles.status}>This marks where the bug is, so it opens after hint 2.</p>
      ) : (
        <Player key={attempt.id} attempt={attempt} />
      )}
    </main>
  );
}

function Player({ attempt }: { attempt: Attempt }) {
  const { visualization, index, isLoading, hasLoadError, load, goToNext, goToPrevious, goToStep } = useVisualization(
    attempt.id,
  );

  // React runs effects twice in development, which would ask Claude for two plans.
  const hasStarted = useRef(false);
  useEffect(() => {
    if (hasStarted.current) return;
    hasStarted.current = true;
    load();
  }, [load]);

  if (hasLoadError && !isLoading) {
    return (
      <div className={styles.status}>
        <p role="alert">Couldn’t visualize this attempt.</p>
        <button type="button" className={styles.retry} onClick={load}>
          Try again
        </button>
      </div>
    );
  }
  if (!visualization) {
    return (
      <p role="status" className={styles.status}>
        <span className="spinner" aria-hidden="true" /> Running your code and planning what to draw. The first time
        takes about 10 seconds.
      </p>
    );
  }

  const handleKeyDown = (event: KeyboardEvent) => {
    // The timeline already moves with the arrow keys.
    if (event.target instanceof HTMLInputElement) return;
    if (event.key === 'ArrowRight') goToNext();
    if (event.key === 'ArrowLeft') goToPrevious();
  };

  const { steps, key_steps, bug_step } = visualization;
  const step = steps[index];

  return (
    <div className={styles.layout} onKeyDown={handleKeyDown}>
      <div className={styles.side}>
        <section className={styles.card} aria-label="Your code">
          <div className={styles.cardHeader}>
            <span>solution.py</span>
            <span>line {step.line}</span>
          </div>
          <CodeView code={attempt.code} highlightedLine={step.line} tone={index + 1 === bug_step ? 'bug' : 'current'} />
        </section>
        <CallStack step={step} previousStep={steps[index - 1]} />
      </div>

      <section className={styles.stage} aria-label="What the code is doing">
        <Explanation testInput={attempt.test_input} visualization={visualization} index={index} />
        <StepControls
          stepNumber={index + 1}
          stepCount={steps.length}
          keySteps={key_steps}
          bugStep={bug_step}
          onPrevious={goToPrevious}
          onNext={goToNext}
          onGoToStep={goToStep}
        />
      </section>
    </div>
  );
}

interface ExplanationProps {
  testInput: string;
  visualization: Visualization;
  index: number;
}

function Explanation({ testInput, visualization, index }: ExplanationProps) {
  const { structure, steps, notes, bug_step, is_complete } = visualization;
  const isBug = index + 1 === bug_step;

  return (
    <>
      <div className={styles.explanation} data-bug={isBug}>
        <p className={styles.testInput}>
          running <span>{testInput}</span>
        </p>
        <p className={styles.bugLabel} data-visible={isBug}>
          Where it goes wrong
        </p>
        <p className={styles.note} aria-live="polite">
          {notes[index]}
        </p>
      </div>
      <div className={styles.drawing}>
        {structure.view === 'array' ? (
          <ArrayView structure={structure} step={steps[index]} isBug={isBug} />
        ) : structure.view === 'tree' ? (
          <TreeView structure={structure} steps={steps} index={index} isBug={isBug} />
        ) : (
          <p className={styles.aside}>
            {structure.view === 'none' ? 'There’s nothing to draw here.' : 'Retrace can’t draw this one yet.'} You can
            still step through the code and its variables.
          </p>
        )}
      </div>
      {!is_complete && <p className={styles.aside}>Recording stopped after {steps.length} steps.</p>}
    </>
  );
}
