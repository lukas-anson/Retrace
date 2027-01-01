import { useMemo } from 'react';
import { layOutLists, type Position } from './layouts';
import { MARGIN, NodeDiagram } from './NodeDiagram';
import { buildLegend, nodeKeys, readNodeState } from './nodeState';
import type { ViewProps } from './viewProps';

const COLUMN_WIDTH = 96;
const ROW_HEIGHT = 130;
const MAX_BEND = 46;

const toPoint = ({ column, row }: Position) => ({
  x: MARGIN + column * COLUMN_WIDTH,
  y: MARGIN + row * ROW_HEIGHT,
});

/** Only a link to the next node along is straight. Others bend, so they don't run through the nodes between. */
function findBend(from: Position, to: Position): number {
  if (from.row !== to.row) return Math.abs(to.row - from.row) > 1 ? MAX_BEND : 0;
  if (to.column === from.column + 1) return 0;
  const distance = Math.abs(to.column - from.column);
  const bend = Math.min(MAX_BEND, 14 + 10 * distance);
  // The bend is measured from the line's own direction, so this keeps every curve below the row.
  return to.column > from.column ? bend : -bend;
}

export function LinkedListView({ structure, steps, index, isBug }: ViewProps) {
  const positions = useMemo(() => layOutLists(steps), [steps]);
  const places = [...positions.values()];
  const nodes = Object.entries(steps[index].nodes);

  if (places.length === 0) return <p>The list is empty: {structure.source} = None</p>;

  return (
    <NodeDiagram
      label={`Linked list with ${nodes.length} nodes`}
      // The extra space holds the end mark on the right and the curved links below.
      width={2 * MARGIN + COLUMN_WIDTH * Math.max(...places.map(({ column }) => column))}
      height={2 * MARGIN + MAX_BEND + ROW_HEIGHT * Math.max(...places.map(({ row }) => row))}
      nodes={nodes.flatMap(([key, { value }]) => {
        const position = positions.get(key);
        return position ? [{ key, text: value, position: toPoint(position) }] : [];
      })}
      edges={nodes.flatMap(([key, { links }]) => {
        const from = positions.get(key);
        const to = links.next ? positions.get(links.next) : undefined;
        if (!from || !to) return [];
        return [{ key, from: toPoint(from), to: toPoint(to), bend: findBend(from, to), isArrow: true }];
      })}
      ends={nodes.flatMap(([key, { links }]) => {
        const position = positions.get(key);
        return position && links.next === null ? [toPoint(position)] : [];
      })}
      state={readNodeState(steps, index, structure, nodeKeys)}
      legend={buildLegend(steps, structure)}
      index={index}
      isBug={isBug}
    />
  );
}
