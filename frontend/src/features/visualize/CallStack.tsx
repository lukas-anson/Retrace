import type { TraceStep } from '../../api/types';
import styles from './CallStack.module.css';

interface CallStackProps {
  functionName: string;
  input: string;
  step: TraceStep;
  previousStep: TraceStep | null;
}

export function CallStack({ functionName, input, step, previousStep }: CallStackProps) {
  const state = step.returned === null ? 'running' : step.isBug ? 'wrong' : 'returned';
  const status =
    step.returned === null ? `running · line ${step.line}` : `returns ${step.returned} · line ${step.line}`;
  const previousValue = (name: string) => previousStep?.variables.find((variable) => variable.name === name)?.value;

  return (
    <section aria-labelledby="stack-heading" className={styles.stack}>
      <h2 id="stack-heading" className={styles.heading}>
        Call stack · newest on top
      </h2>
      <div className={styles.frame} data-state={state}>
        <div className={styles.frameHeader}>
          <span className={styles.call}>
            {functionName}(s={JSON.stringify(input)})
          </span>
          <span className={styles.status}>{status}</span>
        </div>
        <dl className={styles.variables}>
          {step.variables.map((variable) => {
            // Outline what the last line changed, so the eye goes straight to it.
            const isChanged = previousStep !== null && previousValue(variable.name) !== variable.value;
            return (
              <div key={variable.name} className={styles.variable} data-changed={isChanged}>
                <dt>{variable.name}</dt>
                <dd>{variable.value}</dd>
                {isChanged && <span className="visually-hidden">(changed)</span>}
              </div>
            );
          })}
        </dl>
      </div>
    </section>
  );
}
