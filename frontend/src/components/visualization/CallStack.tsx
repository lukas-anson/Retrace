import type { Call, Step } from '../../api/attempts';
import styles from './CallStack.module.css';

interface CallStackProps {
  step: Step;
  previousStep: Step | undefined;
}

export function CallStack({ step, previousStep }: CallStackProps) {
  const running = step.stack[step.stack.length - 1];
  const waiting = step.stack.slice(0, -1).reverse();
  const previousCall = previousStep?.stack.find((call) => call.id === running.id);

  return (
    <section className={styles.stack} aria-labelledby="stack-heading">
      <h2 id="stack-heading" className={styles.heading}>
        Call stack · newest on top
      </h2>
      <div className={styles.running}>
        <div className={styles.header}>
          <span className={styles.function}>{running.function}</span>
          <span>{step.returned ? `returns ${step.returned.text}` : `line ${step.line}`}</span>
        </div>
        <Variables call={running} previousCall={previousCall} />
      </div>
      {waiting.map((call) => (
        <div key={call.id} className={styles.waiting}>
          <span className={styles.function}>{call.function}</span>
          <span>waiting on line {call.line}</span>
        </div>
      ))}
    </section>
  );
}

function Variables({ call, previousCall }: { call: Call; previousCall: Call | undefined }) {
  return (
    <dl className={styles.variables}>
      {Object.entries(call.variables).map(([name, variable]) => {
        const isChanged = previousCall !== undefined && previousCall.variables[name]?.text !== variable.text;
        return (
          <div key={name} className={styles.variable} data-changed={isChanged}>
            <dt>{name}</dt>
            <dd>
              {variable.text}
              {isChanged && <span className="visually-hidden"> (changed)</span>}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
