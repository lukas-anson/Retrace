import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import styles from './SplitPane.module.css';

const STORAGE_KEY = 'retrace.splitPercent';
const DEFAULT_PERCENT = 45;
const MIN_PERCENT = 20;
const MAX_PERCENT = 75;
const KEYBOARD_STEP = 2;

const clamp = (percent: number) => Math.max(MIN_PERCENT, Math.min(percent, MAX_PERCENT));

function readSavedPercent(): number {
  const saved = Number(localStorage.getItem(STORAGE_KEY));
  return saved ? clamp(saved) : DEFAULT_PERCENT;
}

interface SplitPaneProps {
  left: ReactNode;
  right: ReactNode;
  onKeyDown?: (event: KeyboardEvent) => void;
}

/** Two panels with a divider you can drag. The size is remembered in this browser. */
export function SplitPane({ left, right, onKeyDown }: SplitPaneProps) {
  const layoutRef = useRef<HTMLDivElement>(null);
  const [percent, setPercent] = useState(readSavedPercent);

  const resize = (newPercent: number) => {
    const clamped = clamp(newPercent);
    setPercent(clamped);
    localStorage.setItem(STORAGE_KEY, String(clamped));
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const divider = event.currentTarget;
    if (!layoutRef.current || !divider.hasPointerCapture(event.pointerId)) return;
    const { left: start, width } = layoutRef.current.getBoundingClientRect();
    resize(((event.clientX - start - divider.offsetWidth / 2) / width) * 100);
  };

  const handleDividerKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    // The page around it may use the arrow keys too, such as to step through code.
    event.stopPropagation();
    event.preventDefault();
    resize(percent + (event.key === 'ArrowRight' ? KEYBOARD_STEP : -KEYBOARD_STEP));
  };

  return (
    <div
      ref={layoutRef}
      className={styles.layout}
      style={{ '--left-size': `${percent}%` } as CSSProperties}
      onKeyDown={onKeyDown}
    >
      {left}
      <div
        role="separator"
        aria-label="Resize the code panel"
        aria-orientation="vertical"
        aria-valuenow={Math.round(percent)}
        aria-valuemin={MIN_PERCENT}
        aria-valuemax={MAX_PERCENT}
        tabIndex={0}
        title="Drag to resize. Double-click to reset."
        className={styles.divider}
        onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
        onPointerMove={handlePointerMove}
        onDoubleClick={() => resize(DEFAULT_PERCENT)}
        onKeyDown={handleDividerKeyDown}
      />
      {right}
    </div>
  );
}
