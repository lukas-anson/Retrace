import type { Step, TreeNode } from '../../api/attempts';

export interface Position {
  column: number;
  row: number;
}

type Nodes = Record<string, TreeNode>;

/**
 * Gives each node a column from its in-order rank, so no two nodes share one and a lone child still leans left or right.
 * Buggy code can detach nodes or link them in a loop, so every node is placed once, whatever it's linked to.
 */
export function layOutTree(nodes: Nodes): Map<string, Position> {
  const positions = new Map<string, Position>();
  const reached = new Set<string>();
  let column = 0;

  const place = (name: string | null, row: number) => {
    if (name === null || !(name in nodes) || reached.has(name)) return;
    reached.add(name);
    place(nodes[name].links.left, row + 1);
    positions.set(name, { column: column++, row });
    place(nodes[name].links.right, row + 1);
  };

  const children = new Set(Object.values(nodes).flatMap((node) => Object.values(node.links)));
  const names = Object.keys(nodes);
  for (const name of [...names.filter((name) => !children.has(name)), ...names]) {
    if (reached.has(name)) continue;
    // An empty column keeps separate trees apart.
    if (column > 0) column++;
    place(name, 0);
  }
  return positions;
}

/**
 * Places each node where it was first linked and never moves it, so you can see the arrows change instead.
 * A new node goes beside the node it's linked to when there's room, or starts a new row.
 */
export function layOutLists(steps: Step[]): Map<string, Position> {
  const rows: string[][] = [];
  const placed = new Set<string>();

  for (const { nodes } of steps) {
    const added = Object.keys(nodes).filter((name) => !placed.has(name));
    if (added.length === 0) continue;
    const targets = new Set(added.map((name) => nodes[name].links.next));
    // Chains are followed from their heads. The second pass catches nodes that form a loop.
    for (const start of [...added.filter((name) => !targets.has(name)), ...added]) {
      const chain: string[] = [];
      for (let name: string | null = start; name !== null && name in nodes && !placed.has(name);) {
        chain.push(name);
        placed.add(name);
        name = nodes[name].links.next;
      }
      if (chain.length === 0) continue;
      const next = nodes[chain[chain.length - 1]].links.next;
      const rowBefore = rows.find((row) => nodes[row[row.length - 1]]?.links.next === chain[0]);
      const rowAfter = rows.find((row) => row[0] === next);
      if (rowBefore) rowBefore.push(...chain);
      else if (rowAfter) rowAfter.unshift(...chain);
      else rows.push(chain);
    }
  }
  return new Map(rows.flatMap((names, row) => names.map((name, column) => [name, { column, row }] as const)));
}

export interface Point {
  x: number;
  y: number;
}

export interface Link {
  from: string;
  to: string;
}

const NODE_SPACING = 120;

/** Puts each connected group of nodes on its own circle, in the order a search would reach them. */
export function layOutGraph(names: string[], links: Link[]): Map<string, Point> {
  const neighbors = new Map(names.map((name) => [name, new Set<string>()]));
  for (const { from, to } of links) {
    neighbors.get(from)?.add(to);
    neighbors.get(to)?.add(from);
  }

  const positions = new Map<string, Point>();
  const reached = new Set<string>();
  let left = 0;
  for (const start of names) {
    if (reached.has(start)) continue;
    const group = [start];
    reached.add(start);
    for (const name of group) {
      for (const neighbor of neighbors.get(name) ?? []) {
        if (reached.has(neighbor)) continue;
        reached.add(neighbor);
        group.push(neighbor);
      }
    }
    const radius = group.length === 1 ? 0 : Math.max(NODE_SPACING / 2, (group.length * NODE_SPACING) / (2 * Math.PI));
    group.forEach((name, index) => {
      const angle = (2 * Math.PI * index) / group.length - Math.PI / 2;
      positions.set(name, { x: left + radius + radius * Math.cos(angle), y: radius * Math.sin(angle) });
    });
    left += 2 * radius + NODE_SPACING;
  }

  const top = Math.min(0, ...[...positions.values()].map(({ y }) => y));
  for (const point of positions.values()) point.y -= top;
  return positions;
}
