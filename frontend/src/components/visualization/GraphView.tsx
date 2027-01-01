import { useMemo } from 'react';
import { chooseGraphKeys, readGraph } from './graphLinks';
import { layOutGraph } from './layouts';
import { MARGIN, NodeDiagram } from './NodeDiagram';
import { buildLegend, readNodeState } from './nodeState';
import type { ViewProps } from './viewProps';

/** A key is JSON, so that 1 and "1" stay different nodes. */
const showKey = (key: string) => key.replace(/^"|"$/g, '');

export function GraphView({ structure, steps, index, isBug }: ViewProps) {
  const { source } = structure;
  const keys = useMemo(() => chooseGraphKeys(steps, source), [steps, source]);
  // Laid out from every link the code ever makes, so nodes stay put while it builds the graph.
  const positions = useMemo(() => {
    const graphs = steps.map((step) => readGraph(step, source, keys));
    return layOutGraph(
      [...new Set(graphs.flatMap(({ names }) => names))],
      graphs.flatMap(({ links }) => links),
    );
  }, [steps, source, keys]);

  const graph = readGraph(steps[index], source, keys);
  const points = [...positions.values()].map(({ x, y }) => ({ x, y }));
  if (points.length === 0) return <p>{source} has no nodes</p>;

  const toPoint = (key: string) => {
    const { x, y } = positions.get(key)!;
    return { x: x + MARGIN, y: y + MARGIN };
  };
  const linkKeys = new Set(graph.links.map(({ from, to }) => `${from} ${to}`));
  const isTwoWay = ({ from, to }: { from: string; to: string }) => from !== to && linkKeys.has(`${to} ${from}`);

  return (
    <NodeDiagram
      label={`Graph with ${graph.names.length} nodes`}
      width={2 * MARGIN + Math.max(...points.map(({ x }) => x))}
      height={2 * MARGIN + Math.max(...points.map(({ y }) => y))}
      nodes={graph.names.map((key) => ({
        key,
        text: steps[index].nodes[key]?.value ?? showKey(key),
        position: toPoint(key),
      }))}
      edges={[...new Map(graph.links.map((link) => [`${link.from} ${link.to}`, link])).entries()]
        .filter(([, link]) => !isTwoWay(link) || link.from < link.to)
        .map(([key, link]) => ({ key, from: toPoint(link.from), to: toPoint(link.to), isArrow: !isTwoWay(link) }))}
      state={readNodeState(steps, index, structure, keys)}
      legend={buildLegend(steps, structure)}
      index={index}
      isBug={isBug}
    />
  );
}
