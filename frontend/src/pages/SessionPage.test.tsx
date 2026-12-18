import { act, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMockApi, MOCK_BUILD_MS } from '../api/mock/mockApi';
import { POLL_INTERVAL_MS } from '../api/useAttempt';
import { renderApp } from '../test/renderApp';

afterEach(() => {
  vi.useRealTimers();
});

describe('Session page', () => {
  it('shows the failing test from Start', async () => {
    renderApp('/attempts/sample');
    const tests = await screen.findByRole('region', { name: 'Tests' });
    expect(within(tests).getByText('"abba"')).toBeInTheDocument();
    expect(within(tests).getByText('got 3 · expected 2')).toBeInTheDocument();
    expect(within(tests).getByText('1 of 1 failing')).toBeInTheDocument();
  });

  it('runs a test you add and shows whether it passes', async () => {
    const { user } = renderApp('/attempts/sample');
    const tests = await screen.findByRole('region', { name: 'Tests' });

    await user.type(within(tests).getByLabelText('Test input'), 's = "pwwkew"');
    await user.type(within(tests).getByLabelText('Expected output, optional'), '3');
    await user.click(within(tests).getByRole('button', { name: 'Run' }));

    const row = (await within(tests).findByText('"pwwkew"')).closest('li')!;
    expect(within(row).getByText('Passes:')).toBeInTheDocument();
    expect(within(tests).getByText('1 of 2 failing')).toBeInTheDocument();
  });

  it('builds a visualization in the background without blocking the coach', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    let clock = 0;
    const { user } = renderApp(
      '/attempts/sample',
      createMockApi(() => clock),
    );
    const tests = await screen.findByRole('region', { name: 'Tests' });

    await user.click(within(tests).getByRole('button', { name: 'Visualize' }));
    expect(await within(tests).findByText('Building…')).toBeInTheDocument();

    // The rest of the page stays usable while it builds.
    await user.click(screen.getByRole('button', { name: 'Next hint' }));
    expect(await screen.findByText('hint 2 · the bug')).toBeInTheDocument();

    clock = MOCK_BUILD_MS;
    await act(async () => {
      vi.advanceTimersByTime(POLL_INTERVAL_MS);
    });
    expect(await within(tests).findByRole('link', { name: 'Open visualization →' })).toHaveAttribute(
      'href',
      '/attempts/sample/tests/t1/visualize',
    );
  });

  it('stops offering hints after the third', async () => {
    const { user } = renderApp('/attempts/sample');
    const nextHint = await screen.findByRole('button', { name: 'Next hint' });
    await user.click(nextHint);
    await user.click(await screen.findByRole('button', { name: 'Next hint' }));
    expect(await screen.findByRole('button', { name: 'No more hints' })).toBeDisabled();
  });
});
