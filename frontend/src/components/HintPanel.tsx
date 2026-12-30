import styles from './HintPanel.module.css';

const LEVEL_NAMES = ['The pattern', 'The bug', 'The fix in words'];

interface HintPanelProps {
  hints: string[];
  isOpening: boolean;
  hasError: boolean;
  onOpenNext: () => void;
}

export function HintPanel({ hints, isOpening, hasError, onOpenNext }: HintPanelProps) {
  const nextLevelName = LEVEL_NAMES[hints.length];

  return (
    <section className={styles.panel} aria-labelledby="hints-heading">
      <h2 id="hints-heading" className={styles.heading}>
        Hints
      </h2>

      {hints.length > 0 && (
        <ol className={styles.hints}>
          {hints.map((hint, index) => (
            <li key={LEVEL_NAMES[index]} className={styles.hint}>
              <h3 className={styles.level}>{LEVEL_NAMES[index]}</h3>
              <p className={styles.text}>{hint}</p>
            </li>
          ))}
        </ol>
      )}

      {nextLevelName && (
        <button type="button" className={styles.open} disabled={isOpening} onClick={onOpenNext}>
          {isOpening ? 'Reading your code…' : `Show hint ${hints.length + 1}: ${nextLevelName.toLowerCase()}`}
        </button>
      )}

      {hasError && (
        <p role="alert" className={styles.error}>
          Couldn’t get a hint. Try again.
        </p>
      )}
    </section>
  );
}
