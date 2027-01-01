import { useEffect, useMemo, useRef } from 'react';
import type { Step, Structure } from '../../api/attempts';
import styles from './TreeView.module.css';
import { layOutTree, readTreeState, type Position } from './treeState';

const COLUMN_WIDTH = 62;
const ROW_HEIGHT = 96;
const RADIUS = 23;
const MARGIN = 48;
const MAX_LABEL_LENGTH = 12;
// A tree shrinks to fit, but no further than this. After that it scrolls.
const MIN_SCALE = 0.6;

interface TreeViewProps {
  structure: Structure;
  steps: Step[];
  index: number;
  isBug: boolean;
}

const shorten = (text: string) => (text.length > MAX_LABEL_LENGTH ? `${text.slice(0, MAX_LABEL_LENGTH - 1)}…` : text);
const toX = ({ column }: Position) => MARGIN + column * COLUMN_WIDTH;
const toY = ({ depth }: Position) => MARGIN + depth * ROW_HEIGHT;

/** Keeps the current node in view when the tree is too big to fit. */
function showCurrentNode(canvas: HTMLDivElement) {
  const node = canvas.querySelector('[data-state="current"], [data-state="bug"]')?.getBoundingClientRect();
  if (!node) return;
  const view = canvas.getBoundingClientRect();
  const isVisible =
    node.left >= view.left && node.right <= view.right && node.top >= view.top && node.bottom <= view.bottom;
  if (isVisible) return;
  canvas.scrollLeft += node.left + node.width / 2 - (view.left + view.width / 2);
  canvas.scrollTop += node.top + node.height / 2 - (view.top + view.height / 2);
}

export function TreeView({ structure, steps, index, isBug }: TreeViewProps) {
  const layouts = useMemo(() => steps.map((step) => layOutTree(step.nodes)), [steps]);
  // Sized for the largest step, so the drawing doesn't change size while stepping.
  const places = useMemo(() => layouts.flatMap((layout) => [...layout.values()]), [layouts]);
  const canvasRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (canvasRef.current) showCurrentNode(canvasRef.current);
  }, [index]);

  const positions = layouts[index];
  const { nodes } = steps[index];
  const { pointers, empty, waiting, returned, queued, visited } = readTreeState(steps, index, structure);

  if (places.length === 0) return <p className={styles.caption}>The tree is empty: {structure.source} = None</p>;

  const width = 2 * MARGIN + COLUMN_WIDTH * places.reduce((most, { column }) => Math.max(most, column), 0);
  const height = 2 * MARGIN + ROW_HEIGHT * places.reduce((most, { depth }) => Math.max(most, depth), 0);

  const isRecursive = steps.some(({ stack }) =>
    stack.slice(0, -1).some(({ variables }) => structure.current.some((name) => name in variables)),
  );
  const legend = [
    { state: 'current', label: 'here now' },
    ...(isRecursive ? [{ state: 'waiting', label: 'waiting for a call' }] : []),
    ...(structure.frontier ? [{ state: 'queued', label: `in ${structure.frontier}` }] : []),
    ...(isRecursive || structure.visited ? [{ state: 'done', label: 'finished' }] : []),
  ];

  const stateOf = (name: string) => {
    if (pointers.has(name)) return 'current';
    if (waiting.has(name)) return 'waiting';
    if (queued.has(name)) return 'queued';
    if (returned.has(name) || visited.has(name)) return 'done';
    return 'plain';
  };

  return (
    <figure className={styles.figure}>
      <div ref={canvasRef} className={styles.canvas}>
        <svg
          role="img"
          aria-label={`Tree with ${positions.size} nodes`}
          viewBox={`0 0 ${width} ${height}`}
          width={width}
          className={styles.tree}
          style={{ minWidth: width * MIN_SCALE, minHeight: height * MIN_SCALE }}
        >
          {[...positions].flatMap(([name, from]) =>
            Object.entries(nodes[name].links).map(([link, child]) => {
              const to = child === null ? undefined : positions.get(child);
              return (
                to && (
                  <line
                    key={`${name} ${link}`}
                    className={styles.edge}
                    x1={toX(from)}
                    y1={toY(from)}
                    x2={toX(to)}
                    y2={toY(to)}
                  />
                )
              );
            }),
          )}
          {[...positions].map(([name, position]) => {
            const state = stateOf(name);
            const waitingCount = waiting.get(name) ?? 0;
            const result = returned.get(name);
            return (
              <g
                key={name}
                className={styles.node}
                data-state={state === 'current' && isBug ? 'bug' : state}
                transform={`translate(${toX(position)} ${toY(position)})`}
              >
                <circle r={RADIUS} />
                <text className={styles.value}>{shorten(nodes[name].value)}</text>
                <text className={styles.pointer} y={-RADIUS - 11}>
                  {pointers.get(name)?.join(', ')}
                </text>
                {waitingCount > 1 && (
                  <text className={styles.count} x={RADIUS + 4} y={-RADIUS + 4}>
                    ×{waitingCount}
                  </text>
                )}
                {result !== undefined && waitingCount === 0 && (
                  <text className={styles.result} y={RADIUS + 13}>
                    {shorten(result)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <p className={styles.caption} data-bug={isBug}>
        {empty.map((name) => `${name} = None`).join(', ')}
      </p>
      <ul className={styles.legend}>
        {legend.map(({ state, label }) => (
          <li key={state} data-state={state}>
            {label}
          </li>
        ))}
      </ul>
    </figure>
  );
}
