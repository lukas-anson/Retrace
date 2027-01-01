import styles from './Legend.module.css';
import type { LegendItem } from './nodeState';

export function Legend({ items }: { items: LegendItem[] }) {
  return (
    <ul className={styles.legend}>
      {items.map(({ mark, label }) => (
        <li key={mark} data-mark={mark}>
          {label}
        </li>
      ))}
    </ul>
  );
}
