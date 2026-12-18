import type { TestCase } from '../../api/types';
import { AddTestForm } from '../tests/AddTestForm';
import { formatInput, OUTCOME_ICON, OUTCOME_LABEL, outcomeOf } from '../tests/testCases';
import styles from './TestPicker.module.css';

interface TestPickerProps {
  tests: TestCase[];
  selectedTestId: string;
  onPick: (test: TestCase) => void;
  onAdd: (input: string, expected: string) => void;
}

export function TestPicker({ tests, selectedTestId, onPick, onAdd }: TestPickerProps) {
  return (
    <div>
      <ul className={styles.list}>
        {tests.map((test) => {
          const outcome = outcomeOf(test);
          const isSelected = test.id === selectedTestId;
          const isBuilding = test.visualization === 'building';
          return (
            <li key={test.id}>
              <button
                type="button"
                className={styles.row}
                aria-pressed={isSelected}
                disabled={isBuilding}
                onClick={() => onPick(test)}
              >
                <span aria-hidden="true" className={styles.icon} data-outcome={outcome}>
                  {OUTCOME_ICON[outcome]}
                </span>
                <span className="visually-hidden">{OUTCOME_LABEL[outcome]}:</span>
                <span>{formatInput(test.input)}</span>
                {isBuilding ? (
                  <span role="status" className={styles.building}>
                    <span className="spinner" aria-hidden="true" />
                    Building…
                  </span>
                ) : (
                  <span className={styles.outcome} data-outcome={outcome}>
                    {outcome === 'fail' ? `got ${test.got} · expected ${test.expected}` : test.got}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <AddTestForm submitLabel="Trace it" onAdd={onAdd} />
    </div>
  );
}
