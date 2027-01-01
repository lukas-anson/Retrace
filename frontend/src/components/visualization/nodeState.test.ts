import { expect, it } from 'vitest';
import type { Step, Structure, TreeNode } from '../../api/attempts';
import { readGraph } from './graphLinks';
import { layOutLists, layOutTree } from './layouts';
import { markOf, nodeKeys, readNodeState, valueKeys, cellKeys } from './nodeState';

const node = (left: string | null = null, right: string | null = null): TreeNode => ({
  value: '',
  links: { left, right },
});

it('places nodes from left to right and ends when they form a loop', () => {
  const positions = layOutTree({ root: node('a', 'b'), a: node(null, 'c'), b: node(), c: node('root') });
  expect(Object.fromEntries(positions)).toEqual({
    a: { column: 0, row: 1 },
    c: { column: 1, row: 2 },
    root: { column: 2, row: 0 },
    b: { column: 3, row: 1 },
  });
});

it('follows recursive calls from waiting to returned', () => {
  const structure: Structure = {
    view: 'tree',
    source: 'root',
    current: ['node'],
    visited: null,
    frontier: null,
    window: [],
  };
  const call = (id: number, name: string) => ({
    id,
    function: 'dfs',
    line: 1,
    variables: { node: { type: 'TreeNode', text: name, value: { node: name } } },
  });
  const step = (event: Step['event'], stack: Step['stack'], returned: string | null = null): Step => ({
    event,
    line: 1,
    taken: null,
    error: null,
    returned: returned === null ? null : { type: 'int', text: returned, value: null },
    stack,
    nodes: {},
  });
  const [parent, child] = [call(1, 'root'), call(2, 'a')];
  const steps = [
    step('call', [parent]),
    step('call', [parent, child]),
    step('return', [parent, child], '1'),
    step('line', [parent]),
  ];

  const during = readNodeState(steps, 1, structure, nodeKeys);
  expect([...during.pointers]).toEqual([['a', ['node']]]);
  expect([...during.waiting]).toEqual([['root', 1]]);
  expect(during.returned.size).toBe(0);

  const after = readNodeState(steps, 3, structure, nodeKeys);
  expect([...after.returned]).toEqual([['a', '1']]);
  expect(after.waiting.size).toBe(0);
});

const stepWith = (nodes: Step['nodes'], variables: Record<string, unknown> = {}): Step => ({
  event: 'line',
  line: 1,
  taken: null,
  error: null,
  returned: null,
  nodes,
  stack: [
    {
      id: 1,
      function: 'solve',
      line: 1,
      variables: Object.fromEntries(
        Object.entries(variables).map(([name, value]) => [name, { type: '', text: '', value }]),
      ),
    },
  ],
});

it('keeps list nodes in place when their links change', () => {
  const link = (next: string | null): TreeNode => ({ value: '', links: { next } });
  const positions = layOutLists([
    stepWith({ a: link('b'), b: link(null) }),
    stepWith({ a: link('b'), b: link(null), dummy: link('a') }),
    stepWith({ a: link(null), b: link('a'), dummy: link('a'), other: link('other') }),
  ]);
  expect(Object.fromEntries(positions)).toEqual({
    dummy: { column: 0, row: 0 },
    a: { column: 1, row: 0 },
    b: { column: 2, row: 0 },
    other: { column: 0, row: 1 },
  });
});

it('reads a graph from a dict or an adjacency list', () => {
  const dict = stepWith(
    {},
    {
      graph: {
        entries: [
          [0, [1]],
          ['x', []],
        ],
      },
    },
  );
  expect(readGraph(dict, 'graph', valueKeys)).toEqual({ names: ['0', '1', '"x"'], links: [{ from: '0', to: '1' }] });
  const list = stepWith({}, { graph: [[1], []] });
  expect(readGraph(list, 'graph', valueKeys)).toEqual({ names: ['0', '1'], links: [{ from: '0', to: '1' }] });
});

it('marks the cells a grid search is on, has queued and has visited', () => {
  const structure: Structure = {
    view: 'grid',
    source: 'grid',
    current: ['row', 'column'],
    visited: 'visited',
    frontier: 'queue',
    window: [],
  };
  const step = stepWith(
    {},
    {
      row: 0,
      column: 1,
      queue: [[1, 1, 5]],
      visited: [
        [true, true],
        [false, false],
      ],
    },
  );
  const state = readNodeState([step], 0, structure, cellKeys);
  expect(['0,0', '0,1', '1,0', '1,1'].map((key) => markOf(key, state))).toEqual(['done', 'current', 'plain', 'queued']);
});
