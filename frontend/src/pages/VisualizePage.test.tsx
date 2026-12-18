import { act, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createMockApi, MOCK_BUILD_MS } from '../api/mock/mockApi';
import { renderApp } from '../test/renderApp';

/** A mock backend whose clock the test controls, with the "abba" visualization already built. */
async function apiWithBuiltTrace() {
  const clock = { now: 0 };
  const api = createMockApi(() => clock.now);
  await api.requestVisualization('sample', 't1');
  clock.now = MOCK_BUILD_MS;
  return { api, clock };
}

const stage = () => screen.getByRole('region', { name: 'What the code is doing' });

describe('Visualize page', () => {
  it('steps through the trace in sync with the code', async () => {
    const { api } = await apiWithBuiltTrace();
    const { user } = renderApp('/attempts/sample/tests/t1/visualize', api);

    expect(await screen.findByText('step 1 of 22')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '← Prev' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Next →' }));
    expect(screen.getByText('step 2 of 22')).toBeInTheDocument();
    expect(screen.getByText('left and best start at 0.')).toBeInTheDocument();
    expect(screen.getByText('running · line 3')).toBeInTheDocument();
  });

  it('marks the step where the bug happens', async () => {
    const { api } = await apiWithBuiltTrace();
    const { user } = renderApp('/attempts/sample/tests/t1/visualize', api);
    await screen.findByText('step 1 of 22');
    // The label keeps its space on every step (so the visual doesn't jump) and only shows on bug steps.
    const bugLabel = within(stage()).getByText('Where it goes wrong');
    expect(bugLabel).toHaveAttribute('data-visible', 'false');

    await user.keyboard('{ArrowRight>17/}');

    expect(screen.getByText('step 18 of 22')).toBeInTheDocument();
    expect(bugLabel).toHaveAttribute('data-visible', 'true');
    expect(within(stage()).getByText(/left moves back from 2 to 1/)).toBeInTheDocument();
    const changed = screen.getByText('(changed)').closest('div')!;
    expect(within(changed).getByText('left')).toBeInTheDocument();
  });

  it('counts every key press when keys arrive faster than renders', async () => {
    const { api } = await apiWithBuiltTrace();
    renderApp('/attempts/sample/tests/t1/visualize', api);
    await screen.findByText('step 1 of 22');

    // Dispatched back to back with no await, like a held key: no re-render in between.
    act(() => {
      for (let press = 0; press < 5; press++) {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
      }
    });

    expect(screen.getByText('step 6 of 22')).toBeInTheDocument();
  });

  it('builds a new test in the background while you keep stepping', async () => {
    const { api } = await apiWithBuiltTrace();
    const { user } = renderApp('/attempts/sample/tests/t1/visualize', api);
    await screen.findByText('step 1 of 22');

    await user.click(screen.getByRole('tab', { name: /Tests/ }));
    await user.type(screen.getByLabelText('Test input'), 'abcabcbb');
    await user.click(screen.getByRole('button', { name: 'Trace it' }));

    const newRow = (await screen.findByText('"abcabcbb"')).closest('button')!;
    expect(newRow).toBeDisabled();
    expect(within(newRow).getByText('Building…')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Next →' }));
    expect(screen.getByText('step 2 of 22')).toBeInTheDocument();
  });

  it('restarts at step 1 when you switch tests', async () => {
    const { api, clock } = await apiWithBuiltTrace();
    await api.addTest('sample', 'abcabcbb', '3');
    await api.requestVisualization('sample', 't2');
    clock.now += MOCK_BUILD_MS;

    const { user } = renderApp('/attempts/sample/tests/t1/visualize', api);
    await screen.findByText('step 1 of 22');
    await user.keyboard('{ArrowRight>5/}');
    expect(screen.getByText('step 6 of 22')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /Tests/ }));
    await user.click((await screen.findByText('"abcabcbb"')).closest('button')!);

    expect(await screen.findByText('step 1 of 41')).toBeInTheDocument();
    expect(within(stage()).getByText('✓ passes')).toBeInTheDocument();
  });
});
