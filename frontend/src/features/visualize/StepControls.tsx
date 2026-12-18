import type { TraceStep } from '../../api/types';
import styles from './StepControls.module.css';

interface StepControlsProps {
  steps: TraceStep[];
  index: number;
  isFirst: boolean;
  isLast: boolean;
  onPrev: () => void;
  onNext: () => void;
}

export function StepControls({ steps, index, isFirst, isLast, onPrev, onNext }: StepControlsProps) {
  return (
    <div className={styles.controls}>
      <button type="button" className={styles.prev} onClick={onPrev} disabled={isFirst}>
        ← Prev
      </button>
      <div className={styles.middle}>
        {/* One segment per step; bug steps are pre-marked so you can see where trouble is ahead. */}
        <div aria-hidden="true" className={styles.timeline}>
          {steps.map((step, stepIndex) => (
            <span
              key={stepIndex}
              className={styles.tick}
              data-bug={step.isBug}
              data-position={stepIndex === index ? 'current' : stepIndex < index ? 'past' : 'future'}
            />
          ))}
        </div>
        <div className={styles.label}>
          step {index + 1} of {steps.length}
        </div>
      </div>
      <button type="button" className={styles.next} onClick={onNext} disabled={isLast}>
        Next →
      </button>
    </div>
  );
}
