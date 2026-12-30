import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { renderApp } from '../test/renderApp';

const ATTEMPT = {
  id: 4,
  code: 'return 3',
  test_input: 'abba',
  expected: '2',
  actual: '3',
  error: null,
  mistake_type: null,
  opened_hints: [],
  created_at: '2026-12-28T00:00:00Z',
};

afterEach(() => {
  vi.unstubAllGlobals();
});

it('shows a saved attempt', async () => {
  const fetchStub = vi.fn(async () => Response.json(ATTEMPT));
  vi.stubGlobal('fetch', fetchStub);

  renderApp('/attempts/4');

  expect(await screen.findByText('abba')).toBeInTheDocument();
  expect(screen.getByText('your output')).toBeInTheDocument();
  expect(screen.getByLabelText('Code')).toHaveTextContent('return 3');
  expect(fetchStub).toHaveBeenCalledWith('/api/attempts/4');
});

it('says so when the attempt does not exist', async () => {
  vi.stubGlobal('fetch', async () => Response.json({ detail: 'Attempt not found' }, { status: 404 }));

  renderApp('/attempts/999');

  expect(await screen.findByText('Couldn’t load this attempt.')).toBeInTheDocument();
});

it('opens the next hint', async () => {
  const fetchStub = vi.fn(async (_url: string, options?: RequestInit) =>
    Response.json(options?.method === 'POST' ? { ...ATTEMPT, opened_hints: ['Think about the window.'] } : ATTEMPT),
  );
  vi.stubGlobal('fetch', fetchStub);

  renderApp('/attempts/4');
  await userEvent.click(await screen.findByRole('button', { name: 'Show hint 1: the pattern' }));

  expect(await screen.findByText('Think about the window.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Show hint 2: the bug' })).toBeEnabled();
  expect(fetchStub).toHaveBeenLastCalledWith(
    '/api/attempts/4/hints',
    expect.objectContaining({ body: JSON.stringify({ level: 1 }) }),
  );
});
