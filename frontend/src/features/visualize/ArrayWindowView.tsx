import type { TraceStep } from '../../api/types';
import styles from './ArrayWindowView.module.css';

const hasRepeat = (text: string) => new Set(text).size !== text.length;

export function ArrayWindowView({ input, step }: { input: string; step: TraceStep }) {
  if (input.length === 0) return <p className={styles.empty}>s is empty</p>;

  const window = step.window;
  const windowText = window ? input.slice(window.left, window.right + 1) : '';
  const isBroken = hasRepeat(windowText);
  const countInWindow = (ch: string) => windowText.split(ch).length - 1;

  return (
    <figure className={styles.figure}>
      <div className={styles.cells}>
        {Array.from(input).map((ch, index) => {
          const isInWindow = window !== null && index >= window.left && index <= window.right;
          const state = !isInWindow ? 'outside' : isBroken && countInWindow(ch) > 1 ? 'repeat' : 'inside';
          const pointers = [window?.left === index && 'L', window?.right === index && 'R'].filter(Boolean).join(' ');
          return (
            <div key={index} className={styles.column}>
              <div className={styles.cell} data-state={state}>
                {ch}
              </div>
              <div className={styles.index}>{index}</div>
              <div className={styles.pointer}>{pointers}</div>
            </div>
          );
        })}
      </div>
      <figcaption className={styles.caption} data-broken={isBroken}>
        {window
          ? `window "${windowText}" · length ${windowText.length}${isBroken ? ' · has a repeat' : ''}`
          : 'no window yet'}
      </figcaption>
    </figure>
  );
}
