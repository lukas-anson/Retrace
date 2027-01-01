import { useMemo } from 'react';
import { layOutTree, type Position } from './layouts';
import { MARGIN, NodeDiagram } from './NodeDiagram';
import { buildLegend, nodeKeys, readNodeState } from './nodeState';
import type { ViewProps } from './viewProps';

const COLUMN_WIDTH = 62;
const ROW_HEIGHT = 96;

const toPoint = ({ column, row }: Position) => ({ x: MARGIN + column * COLUMN_WIDTH, y: MARGIN + row * ROW_HEIGHT });

export function TreeView({ structure, steps, index, isBug }: ViewProps) {
  const layouts = useMemo(() => steps.map((step) => layOutTree(step.nodes)), [steps]);
  // Sized for the largest step, so the drawing doesn't change size while stepping.
  const places = useMemo(() => layouts.flatMap((layout) => [...layout.values()]), [layouts]);
  const { nodes } = steps[index];
  const positions = [...layouts[index]];

  if (places.length === 0) return <p>The tree is empty: {structure.source} = None</p>;

  return (
    <NodeDiagram
      label={`Tree with ${positions.length} nodes`}
      width={2 * MARGIN + COLUMN_WIDTH * places.reduce((most, { column }) => Math.max(most, column), 0)}
      height={2 * MARGIN + ROW_HEIGHT * places.reduce((most, { row }) => Math.max(most, row), 0)}
      nodes={positions.map(([key, position]) => ({ key, text: nodes[key].value, position: toPoint(position) }))}
      edges={positions.flatMap(([key, position]) =>
        Object.entries(nodes[key].links).flatMap(([link, child]) => {
          const to = child === null ? undefined : layouts[index].get(child);
          return to ? [{ key: `${key} ${link}`, from: toPoint(position), to: toPoint(to) }] : [];
        }),
      )}
      state={readNodeState(steps, index, structure, nodeKeys)}
      legend={buildLegend(steps, structure)}
      index={index}
      isBug={isBug}
    />
  );
}
