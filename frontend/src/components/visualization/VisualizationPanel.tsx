import type { KeyboardEvent } from 'react';
import type { Visualization } from '../../api/attempts';
import { useVisualization } from '../../api/useVisualization';
import { CodeView } from '../CodeView';
import { ArrayView } from './ArrayView';
import { CallStack } from './CallStack';
import { StepControls } from './StepControls';
import styles from './VisualizationPanel.module.css';

export function VisualizationPanel({ attemptId, code }: { attemptId: number; code: string }) {
  const { visualization, index, isLoading, hasLoadError, load, goToNext, goToPrevious, goToStep } =
    useVisualization(attemptId);

  return (
    <section className={styles.panel} aria-labelledby="visualization-heading">
      <h2 id="visualization-heading" className={styles.heading}>
        Watch your code run
      </h2>

      {visualization ? (
        <Player
          code={code}
          visualization={visualization}
          index={index}
          onNext={goToNext}
          onPrevious={goToPrevious}
          onGoToStep={goToStep}
        />
      ) : (
        <button type="button" className={styles.start} disabled={isLoading} onClick={load}>
          {isLoading ? 'Recording your code…' : 'Show it step by step'}
        </button>
      )}

      {hasLoadError && (
        <p role="alert" className={styles.error}>
          Couldn’t visualize this attempt. Try again.
        </p>
      )}
    </section>
  );
}

interface PlayerProps {
  code: string;
  visualization: Visualization;
  index: number;
  onNext: () => void;
  onPrevious: () => void;
  onGoToStep: (stepNumber: number) => void;
}

function Player({ code, visualization, index, onNext, onPrevious, onGoToStep }: PlayerProps) {
  const { structure, steps, notes, key_steps, bug_step, is_complete } = visualization;
  const step = steps[index];
  const isBug = index + 1 === bug_step;

  const handleKeyDown = (event: KeyboardEvent) => {
    // The slider already moves with the arrow keys.
    if (event.target instanceof HTMLInputElement) return;
    if (event.key === 'ArrowRight') onNext();
    if (event.key === 'ArrowLeft') onPrevious();
  };

  return (
    <div className={styles.player} onKeyDown={handleKeyDown}>
      <div className={styles.code}>
        <CodeView code={code} highlightedLine={step.line} tone={isBug ? 'bug' : 'current'} />
        <CallStack step={step} previousStep={steps[index - 1]} />
      </div>

      <div className={styles.stage}>
        <div className={styles.explanation} data-bug={isBug}>
          <p className={styles.bugLabel} data-visible={isBug}>
            Where it goes wrong
          </p>
          <p className={styles.note} aria-live="polite">
            {notes[index]}
          </p>
        </div>
        <div className={styles.drawing}>
          {structure.view === 'array' ? (
            <ArrayView structure={structure} step={step} isBug={isBug} />
          ) : (
            <p className={styles.noDrawing}>
              Retrace can’t draw this one yet. You can still step through the code and its variables.
            </p>
          )}
        </div>
        {!is_complete && <p className={styles.noDrawing}>Recording stopped after {steps.length} steps.</p>}
        <StepControls
          stepNumber={index + 1}
          stepCount={steps.length}
          keySteps={key_steps}
          bugStep={bug_step}
          onPrevious={onPrevious}
          onNext={onNext}
          onGoToStep={onGoToStep}
        />
      </div>
    </div>
  );
}
