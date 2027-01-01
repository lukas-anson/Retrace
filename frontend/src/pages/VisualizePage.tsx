import { useEffect, type ComponentType, type KeyboardEvent, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import type { Attempt, Structure, Visualization } from '../api/attempts';
import { useAttempt } from '../api/useAttempt';
import { usePlayer } from '../api/usePlayer';
import { useVisualizations } from '../api/useVisualizations';
import { CodeView } from '../components/CodeView';
import { SplitPane } from '../components/SplitPane';
import { ArrayView } from '../components/visualization/ArrayView';
import { CallStack } from '../components/visualization/CallStack';
import { GraphView } from '../components/visualization/GraphView';
import { GridView } from '../components/visualization/GridView';
import { LinkedListView } from '../components/visualization/LinkedListView';
import { StepControls } from '../components/visualization/StepControls';
import { TreeView } from '../components/visualization/TreeView';
import type { ViewProps } from '../components/visualization/viewProps';
import styles from './VisualizePage.module.css';

const VIEWS: Record<Exclude<Structure['view'], 'none'>, ComponentType<ViewProps>> = {
  array: ArrayView,
  grid: GridView,
  tree: TreeView,
  linked_list: LinkedListView,
  graph: GraphView,
};

export function VisualizePage() {
  const { attemptId = '' } = useParams();
  const { attempt, hasError } = useAttempt(attemptId);

  if (hasError) return <main className={styles.message}>Couldn’t load this attempt.</main>;
  if (!attempt) return <main className={styles.message} aria-busy="true" />;

  return (
    <main className={styles.page}>
      <title>{`${attempt.title} · Retrace`}</title>
      <div>
        <nav aria-label="Breadcrumb" className={styles.breadcrumb}>
          <Link to={`/attempts/${attempt.id}`}>← Back to hints and chat</Link>
        </nav>
        <h1 className={styles.heading}>{attempt.title}</h1>
      </div>
      <Visualizer key={attempt.id} attempt={attempt} />
    </main>
  );
}

function Visualizer({ attempt }: { attempt: Attempt }) {
  const { builds, start, markSeen } = useVisualizations();
  const { id, title } = attempt;
  const build = builds[id];

  useEffect(() => {
    // A failed build waits for you to try again.
    if (!build) start({ id, title });
    if (build?.status === 'ready') markSeen(id);
  }, [build, start, markSeen, id, title]);

  if (build?.status === 'ready') return <Player attempt={attempt} visualization={build.visualization} />;

  return (
    <SplitPane
      left={
        <div className={styles.side}>
          <CodeCard>
            <CodeView code={attempt.code} />
          </CodeCard>
        </div>
      }
      right={
        <section className={styles.stage} aria-label="What the code is doing">
          <div className={styles.status}>
            {build?.status === 'failed' ? (
              <>
                <p role="alert">Couldn’t visualize this attempt.</p>
                <button type="button" className={styles.retry} onClick={() => start(attempt)}>
                  Try again
                </button>
              </>
            ) : (
              <p role="status">
                <span className="spinner" aria-hidden="true" /> Running your code and planning what to draw…
              </p>
            )}
          </div>
        </section>
      }
    />
  );
}

function CodeCard({ line, children }: { line?: number; children: ReactNode }) {
  return (
    <section className={styles.card} aria-label="Your code">
      <div className={styles.cardHeader}>
        <span>solution.py</span>
        <span>{line === undefined ? 'Python 3' : `line ${line}`}</span>
      </div>
      {children}
    </section>
  );
}

function Player({ attempt, visualization }: { attempt: Attempt; visualization: Visualization }) {
  const { structure, steps, notes, key_steps, bug_step, is_complete } = visualization;
  const { index, goToNext, goToPrevious, goToStep } = usePlayer(steps.length);
  const step = steps[index];
  const isBug = index + 1 === bug_step;
  const View = structure.view === 'none' ? null : VIEWS[structure.view];

  const handleKeyDown = (event: KeyboardEvent) => {
    // The timeline already moves with the arrow keys.
    if (event.target instanceof HTMLInputElement) return;
    if (event.key === 'ArrowRight') goToNext();
    if (event.key === 'ArrowLeft') goToPrevious();
  };

  return (
    <SplitPane
      onKeyDown={handleKeyDown}
      left={
        <div className={styles.side}>
          <CodeCard line={step.line}>
            <CodeView code={attempt.code} highlightedLine={step.line} tone={isBug ? 'bug' : 'current'} />
          </CodeCard>
          <CallStack step={step} previousStep={steps[index - 1]} />
        </div>
      }
      right={
        <section className={styles.stage} aria-label="What the code is doing">
          <div className={styles.explanation} data-bug={isBug}>
            <p className={styles.testInput}>
              running <span>{attempt.test_input}</span>
            </p>
            <p className={styles.bugLabel} data-visible={isBug}>
              Where it goes wrong
            </p>
            <p className={styles.note} aria-live="polite">
              {notes[index]}
            </p>
          </div>
          <div className={styles.drawing}>
            {View ? (
              <View structure={structure} steps={steps} index={index} isBug={isBug} />
            ) : (
              <p>There’s nothing to draw here. You can still step through the code and its variables.</p>
            )}
          </div>
          {!is_complete && <p className={styles.aside}>Recording stopped after {steps.length} steps.</p>}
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
      }
    />
  );
}
