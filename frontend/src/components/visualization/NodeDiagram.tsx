import { useId } from 'react';
import { Legend } from './Legend';
import styles from './NodeDiagram.module.css';
import { markOf, type LegendItem, type NodeState } from './nodeState';
import type { Point } from './layouts';
import { useCurrentInView } from './useCurrentInView';

export const RADIUS = 23;
export const MARGIN = 48;
const MAX_LABEL_LENGTH = 12;
// A diagram shrinks to fit, but no further than this. After that it scrolls.
const MIN_SCALE = 0.6;
// The recorder names a second node with the same value "node 4 #2", and the call stack shows that name.
const COPY_NUMBER = /#\d+$/;

export interface Edge {
  key: string;
  from: Point;
  to: Point;
  isArrow?: boolean;
  /** How far the line bends away from straight, in pixels. */
  bend?: number;
}

interface NodeDiagramProps {
  label: string;
  width: number;
  height: number;
  nodes: { key: string; text: string; position: Point }[];
  edges: Edge[];
  /** Nodes whose link is None, drawn as a short line that ends. */
  ends?: Point[];
  state: NodeState;
  legend: LegendItem[];
  index: number;
  isBug: boolean;
}

const shorten = (text: string) => (text.length > MAX_LABEL_LENGTH ? `${text.slice(0, MAX_LABEL_LENGTH - 1)}…` : text);

function drawEdge({ from, to, isArrow, bend = 0 }: Edge): string {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  if (length === 0) {
    const { x, y } = from;
    return `M ${x + 8} ${y - RADIUS + 2} C ${x + 14} ${y - 62}, ${x + 62} ${y - 14}, ${x + RADIUS + 3} ${y - 6}`;
  }
  const control = {
    x: (from.x + to.x) / 2 - ((to.y - from.y) / length) * bend * 2,
    y: (from.y + to.y) / 2 + ((to.x - from.x) / length) * bend * 2,
  };
  // Starts and ends at the circles' edges, so an arrowhead isn't hidden under a node.
  const trim = (point: Point, gap: number): Point => {
    const distance = Math.hypot(control.x - point.x, control.y - point.y) || 1;
    return {
      x: point.x + ((control.x - point.x) / distance) * gap,
      y: point.y + ((control.y - point.y) / distance) * gap,
    };
  };
  const start = trim(from, RADIUS);
  const end = trim(to, RADIUS + (isArrow ? 4 : 0));
  return `M ${start.x} ${start.y} Q ${control.x} ${control.y} ${end.x} ${end.y}`;
}

export function NodeDiagram(props: NodeDiagramProps) {
  const { label, width, height, nodes, edges, ends = [], state, legend, index, isBug } = props;
  const canvasRef = useCurrentInView(index);
  const arrowId = useId();

  return (
    <figure className={styles.figure}>
      <div ref={canvasRef} className={styles.canvas}>
        <svg
          role="img"
          aria-label={label}
          viewBox={`0 0 ${width} ${height}`}
          width={width}
          className={styles.diagram}
          style={{ minWidth: width * MIN_SCALE, minHeight: height * MIN_SCALE }}
        >
          <marker id={arrowId} viewBox="0 0 8 8" refX="6" refY="4" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M 0 0 L 8 4 L 0 8 z" className={styles.arrowhead} />
          </marker>
          {edges.map((edge) => (
            <path
              key={edge.key}
              className={styles.edge}
              d={drawEdge(edge)}
              markerEnd={edge.isArrow ? `url(#${arrowId})` : undefined}
            />
          ))}
          {ends.map(({ x, y }) => (
            <path key={`${x} ${y}`} className={styles.edge} d={`M ${x + RADIUS} ${y} h 14 m 0 -7 v 14`} />
          ))}
          {nodes.map(({ key, text, position }) => {
            const mark = markOf(key, state);
            const waitingCount = state.waiting.get(key) ?? 0;
            const result = state.returned.get(key);
            return (
              <g
                key={key}
                className={styles.node}
                data-mark={mark === 'current' && isBug ? 'bug' : mark}
                transform={`translate(${position.x} ${position.y})`}
              >
                <circle r={RADIUS} />
                <text className={styles.value}>{shorten(text)}</text>
                <text className={styles.copyNumber} y={14}>
                  {key.match(COPY_NUMBER)?.[0]}
                </text>
                <text className={styles.pointer} y={-RADIUS - 11}>
                  {state.pointers.get(key)?.join(', ')}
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
        {state.empty.map((name) => `${name} = None`).join(', ')}
      </p>
      <Legend items={legend} />
    </figure>
  );
}
