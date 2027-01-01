import type { Step } from '../../api/attempts';
import type { Link } from './layouts';
import { nodeKeys, valueKeys, type KeyReader } from './nodeState';
import { findVariable } from './values';

export interface Graph {
  names: string[];
  links: Link[];
}

/** Linked nodes come from the recorded nodes. A dict or adjacency list is read from the variable itself. */
export function chooseGraphKeys(steps: Step[], source: string | null): KeyReader {
  const values = steps.map((step) => (source === null ? undefined : findVariable(step, source)?.value));
  return values.some((value) => nodeKeys.readItem(value) !== null) ? nodeKeys : valueKeys;
}

export function readGraph(step: Step, source: string | null, keys: KeyReader): Graph {
  if (keys === nodeKeys) {
    return {
      names: Object.keys(step.nodes),
      links: Object.entries(step.nodes).flatMap(([from, node]) =>
        Object.values(node.links).flatMap((to) => (to === null ? [] : [{ from, to }])),
      ),
    };
  }

  const value = source === null ? undefined : findVariable(step, source)?.value;
  let rows: [unknown, unknown][] = [];
  if (Array.isArray(value)) rows = value.map((neighbors, index) => [index, neighbors]);
  else if (typeof value === 'object' && value !== null && 'entries' in value && Array.isArray(value.entries)) {
    rows = value.entries;
  }

  const names = new Set<string>();
  const links: Link[] = [];
  for (const [item, neighbors] of rows) {
    const from = keys.readItem(item);
    if (from === null) continue;
    names.add(from);
    for (const neighbor of Array.isArray(neighbors) ? neighbors : [neighbors]) {
      const to = keys.readItem(neighbor);
      if (to === null) continue;
      names.add(to);
      links.push({ from, to });
    }
  }
  return { names: [...names], links };
}
