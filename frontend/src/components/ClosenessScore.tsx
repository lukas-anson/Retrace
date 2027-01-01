import type { Closeness } from '../api/attempts';
import styles from './ClosenessScore.module.css';

const APPROACH_LABELS: Record<Closeness['approach'], string> = {
  wrong: 'Needs a different approach',
  partial: 'Approach is partly there',
  slow: 'Right answers, but too slow',
  right: 'Right approach',
};

const CODE_LABELS: Record<Closeness['code'], string> = {
  mostly_wrong: 'most of the code needs work',
  several_fixes: 'a few fixes to go',
  one_fix: 'one fix to go',
  correct: 'the code does what you meant',
};

export function ClosenessScore({ closeness }: { closeness: Closeness }) {
  const { score, approach, code } = closeness;
  return (
    <p className={styles.closeness}>
      <span className={styles.score}>{score}% there</span>
      <span aria-hidden="true" className={styles.track}>
        <span className={styles.fill} style={{ width: `${score}%` }} />
      </span>
      <span>
        {APPROACH_LABELS[approach]}, {CODE_LABELS[code]}
      </span>
    </p>
  );
}
