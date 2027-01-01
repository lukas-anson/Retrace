import type { CSSProperties } from 'react';
import type { Step, Structure } from '../../api/attempts';
import styles from './ArrayView.module.css';
import { findVariable, formatValue } from './values';

const MAX_CELLS = 100;

interface ArrayViewProps {
  structure: Structure;
  step: Step;
  isBug: boolean;
}

function readIndex(step: Step, name: string): number | null {
  const value = findVariable(step, name)?.value;
  return typeof value === 'number' ? value : null;
}

export function ArrayView({ structure, step, isBug }: ArrayViewProps) {
  const { source, current, window } = structure;
  const value = source === null ? undefined : findVariable(step, source)?.value;
  const items = typeof value === 'string' ? Array.from(value) : Array.isArray(value) ? value.map(formatValue) : null;

  if (items === null) return <p className={styles.caption}>{source} has no value yet</p>;

  const pointerNames = [...new Set([...window, ...current])];
  const pointers = pointerNames.flatMap((name) => {
    const index = readIndex(step, name);
    return index === null ? [] : [{ name, index }];
  });
  const outside = pointers.filter(({ index }) => index < 0 || index >= items.length);
  const [left, right] = window.map((name) => readIndex(step, name));
  const isInWindow = (index: number) =>
    typeof left === 'number' && typeof right === 'number' && index >= left && index <= right;

  return (
    <figure className={styles.figure} style={{ '--pointer-count': pointerNames.length } as CSSProperties}>
      <figcaption className={styles.caption}>{items.length === 0 ? `${source} is empty` : source}</figcaption>
      <div className={styles.cells}>
        {items.slice(0, MAX_CELLS).map((item, index) => {
          const names = pointers.filter((pointer) => pointer.index === index).map((pointer) => pointer.name);
          const isMarked = window.length > 0 ? isInWindow(index) : names.length > 0;
          return (
            <div key={index} className={styles.column}>
              <div className={styles.cell} data-state={isMarked ? (isBug ? 'bug' : 'marked') : 'plain'}>
                {item}
              </div>
              <div className={styles.index}>{index}</div>
              <div className={styles.pointers}>
                {names.map((name) => (
                  <div key={name} className={styles.pointer}>
                    {name}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      {items.length > MAX_CELLS && <p className={styles.caption}>Showing the first {MAX_CELLS} items</p>}
      <p className={styles.caption}>
        {outside.length > 0 &&
          `${outside.map(({ name, index }) => `${name} = ${index}`).join(', ')} (outside ${source})`}
      </p>
    </figure>
  );
}
