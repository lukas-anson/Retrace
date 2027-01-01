import styles from './StepControls.module.css';

interface StepControlsProps {
  stepNumber: number;
  stepCount: number;
  keySteps: number[];
  bugStep: number | null;
  onPrevious: () => void;
  onNext: () => void;
  onGoToStep: (stepNumber: number) => void;
}

export function StepControls({
  stepNumber,
  stepCount,
  keySteps,
  bugStep,
  onPrevious,
  onNext,
  onGoToStep,
}: StepControlsProps) {
  return (
    <div className={styles.controls}>
      <div className={styles.row}>
        {/* aria-disabled keeps focus on the button at either end, so the arrow keys still work. */}
        <button type="button" className={styles.previous} aria-disabled={stepNumber === 1} onClick={onPrevious}>
          ← Back
        </button>
        <label className={styles.slider}>
          <span>
            Step {stepNumber} of {stepCount}
          </span>
          <span aria-hidden="true" className={styles.timeline}>
            {Array.from({ length: stepCount }, (_, index) => (
              <span
                key={index}
                className={styles.tick}
                data-bug={index + 1 === bugStep}
                data-position={index + 1 === stepNumber ? 'current' : index + 1 < stepNumber ? 'past' : 'future'}
              />
            ))}
          </span>
          <input
            type="range"
            min={1}
            max={stepCount}
            value={stepNumber}
            onChange={(event) => onGoToStep(Number(event.target.value))}
          />
        </label>
        <button type="button" className={styles.next} aria-disabled={stepNumber === stepCount} onClick={onNext}>
          Next →
        </button>
      </div>

      <div className={styles.keySteps}>
        <span>Key steps</span>
        {[...new Set(keySteps)]
          .sort((first, second) => first - second)
          .map((keyStep) => (
            <button
              key={keyStep}
              type="button"
              className={styles.keyStep}
              data-bug={keyStep === bugStep}
              aria-current={keyStep === stepNumber ? 'step' : undefined}
              aria-label={keyStep === bugStep ? `Step ${keyStep}, the bug` : `Step ${keyStep}`}
              onClick={() => onGoToStep(keyStep)}
            >
              {keyStep === bugStep ? `${keyStep} · bug` : keyStep}
            </button>
          ))}
      </div>
    </div>
  );
}
