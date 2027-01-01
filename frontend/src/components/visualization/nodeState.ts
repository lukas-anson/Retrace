import type { Step, Structure, Variable } from '../../api/attempts';
import { findVariable } from './values';

type Lookup = (name: string) => Variable | undefined;

interface Place {
  key: string;
  /** What to call it, such as "node" or "row, column". */
  name: string;
}

/** How a structure turns recorded values into the keys of its nodes or cells. */
export interface KeyReader {
  /** Reads the current position from a call's variables. */
  readCurrent: (current: string[], lookUp: Lookup) => Place[];
  /** Reads one item of a queue or visited set. Null when it isn't a place in the structure. */
  readItem: (value: unknown) => string | null;
}

export const nodeKeys: KeyReader = {
  readCurrent: (current, lookUp) =>
    current.flatMap((name) => {
      const key = nodeKeys.readItem(lookUp(name)?.value);
      return key === null ? [] : [{ key, name }];
    }),
  readItem: (value) => {
    // Queues often hold tuples such as (node, depth).
    const item = Array.isArray(value) ? value[0] : value;
    return typeof item === 'object' && item !== null && 'node' in item ? String(item.node) : null;
  },
};

/** For graphs stored as a dict or list, where a node is a plain number or string. */
export const valueKeys: KeyReader = {
  readCurrent: (current, lookUp) =>
    current.flatMap((name) => {
      const key = valueKeys.readItem(lookUp(name)?.value);
      return key === null ? [] : [{ key, name }];
    }),
  readItem: (value) => {
    const item = Array.isArray(value) ? value[0] : value;
    return typeof item === 'number' || typeof item === 'string' ? JSON.stringify(item) : null;
  },
};

export const cellKeys: KeyReader = {
  readCurrent: (current, lookUp) => {
    const [row, column] = current.map((name) => lookUp(name)?.value);
    return typeof row === 'number' && typeof column === 'number'
      ? [{ key: `${row},${column}`, name: current.join(', ') }]
      : [];
  },
  readItem: (value) => {
    if (!Array.isArray(value)) return null;
    const [row, column] = value;
    return typeof row === 'number' && typeof column === 'number' ? `${row},${column}` : null;
  },
};

function readItems(variable: Variable | undefined, readItem: KeyReader['readItem']): string[] {
  const value = variable?.value;
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => {
      // visited[i] = True, or visited[row][column] = True for a grid.
      if (typeof item === 'boolean') return item ? (readItem(index) ?? []) : [];
      if (Array.isArray(item) && typeof item[0] === 'boolean') {
        return item.flatMap((isVisited, column) => (isVisited ? (readItem([index, column]) ?? []) : []));
      }
      return readItem(item) ?? [];
    });
  }
  if (typeof value === 'object' && value !== null && 'entries' in value && Array.isArray(value.entries)) {
    return value.entries.flatMap(([key]) => readItem(key) ?? []);
  }
  return [];
}

export type Mark = 'current' | 'waiting' | 'queued' | 'done' | 'plain';

export interface NodeState {
  /** The variables pointing at each place right now. */
  pointers: Map<string, string[]>;
  /** The current variables that hold None. */
  empty: string[];
  /** How many unfinished calls to one function are on each place, apart from the running one. */
  waiting: Map<string, number>;
  /** What the latest finished call on each place returned. */
  returned: Map<string, string>;
  queued: Set<string>;
  visited: Set<string>;
}

export function readNodeState(
  steps: Step[],
  index: number,
  structure: Structure,
  { readCurrent, readItem }: KeyReader,
): NodeState {
  const step = steps[index];
  const current = [...new Set(structure.current)];
  const find = (name: string | null) => (name === null ? undefined : findVariable(step, name));
  const keysOf = (variables: Record<string, Variable>) =>
    new Set(readCurrent(current, (name) => variables[name]).map(({ key }) => key));

  const state: NodeState = {
    pointers: new Map(),
    empty: current.filter((name) => find(name)?.value === null),
    waiting: new Map(),
    returned: new Map(),
    queued: new Set(readItems(find(structure.frontier), readItem)),
    visited: new Set(readItems(find(structure.visited), readItem)),
  };

  for (const { key, name } of readCurrent(current, find)) {
    state.pointers.set(key, [...(state.pointers.get(key) ?? []), name]);
  }

  const waitingCalls = step.stack.slice(0, -1);
  for (const call of waitingCalls) {
    const sameFunction = waitingCalls.filter((other) => other.function === call.function);
    for (const key of keysOf(call.variables)) {
      const count = sameFunction.filter((other) => keysOf(other.variables).has(key)).length;
      state.waiting.set(key, Math.max(state.waiting.get(key) ?? 0, count));
    }
  }

  // Only the places a call was given: a loop's variable also holds one when its function returns.
  const argumentKeys = new Map<number, Set<string>>();
  for (const { event, stack, returned } of steps.slice(0, index + 1)) {
    const running = stack[stack.length - 1];
    if (event === 'call') argumentKeys.set(running.id, keysOf(running.variables));
    if (event === 'return' && returned) {
      for (const key of argumentKeys.get(running.id) ?? []) state.returned.set(key, returned.text);
    }
  }
  return state;
}

export function markOf(key: string, { pointers, waiting, queued, returned, visited }: NodeState): Mark {
  if (pointers.has(key)) return 'current';
  if (waiting.has(key)) return 'waiting';
  if (queued.has(key)) return 'queued';
  if (returned.has(key) || visited.has(key)) return 'done';
  return 'plain';
}

export interface LegendItem {
  mark: Mark;
  label: string;
}

export function buildLegend(steps: Step[], structure: Structure): LegendItem[] {
  const isRecursive = steps.some(({ stack }) =>
    stack.slice(0, -1).some(({ variables }) => structure.current.some((name) => name in variables)),
  );
  return [
    ...(structure.current.length > 0 ? [{ mark: 'current' as const, label: 'here now' }] : []),
    ...(isRecursive ? [{ mark: 'waiting' as const, label: 'waiting for a call' }] : []),
    ...(structure.frontier ? [{ mark: 'queued' as const, label: `in ${structure.frontier}` }] : []),
    ...(structure.visited
      ? [{ mark: 'done' as const, label: `in ${structure.visited}` }]
      : isRecursive
        ? [{ mark: 'done' as const, label: 'finished' }]
        : []),
  ];
}
