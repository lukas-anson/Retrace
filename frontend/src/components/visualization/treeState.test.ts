import { expect, it } from 'vitest';
import type { Step, Structure, TreeNode } from '../../api/attempts';
import { layOutTree, readTreeState } from './treeState';

const node = (left: string | null = null, right: string | null = null): TreeNode => ({
  value: '',
  links: { left, right },
});

it('places nodes from left to right and ends when they form a loop', () => {
  const positions = layOutTree({ root: node('a', 'b'), a: node(null, 'c'), b: node(), c: node('root') });
  expect(Object.fromEntries(positions)).toEqual({
    a: { column: 0, depth: 1 },
    c: { column: 1, depth: 2 },
    root: { column: 2, depth: 0 },
    b: { column: 3, depth: 1 },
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

  const during = readTreeState(steps, 1, structure);
  expect([...during.pointers]).toEqual([['a', ['node']]]);
  expect([...during.waiting]).toEqual([['root', 1]]);
  expect(during.returned.size).toBe(0);

  const after = readTreeState(steps, 3, structure);
  expect([...after.returned]).toEqual([['a', '1']]);
  expect(after.waiting.size).toBe(0);
});
