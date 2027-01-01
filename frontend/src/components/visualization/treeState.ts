import type { Step, Structure, TreeNode, Variable } from '../../api/attempts';
import { findVariable } from './values';

export interface Position {
  column: number;
  depth: number;
}

/**
 * Gives each node a column from its in-order rank, so no two nodes share one and a lone child still leans left or right.
 * Buggy code can detach nodes or link them in a loop, so every node is placed once, whatever it's linked to.
 */
export function layOutTree(nodes: Record<string, TreeNode>): Map<string, Position> {
  const positions = new Map<string, Position>();
  const reached = new Set<string>();
  let column = 0;

  const place = (name: string | null, depth: number) => {
    if (name === null || !(name in nodes) || reached.has(name)) return;
    reached.add(name);
    place(nodes[name].links.left, depth + 1);
    positions.set(name, { column: column++, depth });
    place(nodes[name].links.right, depth + 1);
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

function readNode(variable: Variable | undefined): string | null {
  const value = variable?.value;
  if (typeof value !== 'object' || value === null || !('node' in value)) return null;
  return String(value.node);
}

function readNodes(variable: Variable | undefined): string[] {
  if (!Array.isArray(variable?.value)) return [];
  return variable.value.flatMap((value) => readNode({ type: '', text: '', value }) ?? []);
}

export interface TreeState {
  /** The variables pointing at each node right now. */
  pointers: Map<string, string[]>;
  /** The current variables that hold None. */
  empty: string[];
  /** How many unfinished calls to one function are on each node, apart from the running one. */
  waiting: Map<string, number>;
  /** What the latest finished call on each node returned. */
  returned: Map<string, string>;
  queued: Set<string>;
  visited: Set<string>;
}

export function readTreeState(steps: Step[], index: number, structure: Structure): TreeState {
  const step = steps[index];
  const state: TreeState = {
    pointers: new Map(),
    empty: [],
    waiting: new Map(),
    returned: new Map(),
    queued: new Set(readNodes(structure.frontier === null ? undefined : findVariable(step, structure.frontier))),
    visited: new Set(readNodes(structure.visited === null ? undefined : findVariable(step, structure.visited))),
  };

  for (const name of new Set(structure.current)) {
    const variable = findVariable(step, name);
    const node = readNode(variable);
    if (node !== null) state.pointers.set(node, [...(state.pointers.get(node) ?? []), name]);
    else if (variable?.value === null) state.empty.push(name);
  }

  const nodesOf = (variables: Record<string, Variable>) =>
    new Set(structure.current.flatMap((name) => readNode(variables[name]) ?? []));

  const waitingCalls = step.stack.slice(0, -1);
  for (const call of waitingCalls) {
    const sameFunction = waitingCalls.filter((other) => other.function === call.function);
    for (const node of nodesOf(call.variables)) {
      const count = sameFunction.filter((other) => nodesOf(other.variables).has(node)).length;
      state.waiting.set(node, Math.max(state.waiting.get(node) ?? 0, count));
    }
  }

  // Only the nodes a call was given: a loop's variable also holds a node when its function returns.
  const argumentNodes = new Map<number, Set<string>>();
  for (const { event, stack, returned } of steps.slice(0, index + 1)) {
    const running = stack[stack.length - 1];
    if (event === 'call') argumentNodes.set(running.id, nodesOf(running.variables));
    if (event === 'return' && returned) {
      for (const node of argumentNodes.get(running.id) ?? []) state.returned.set(node, returned.text);
    }
  }
  return state;
}
