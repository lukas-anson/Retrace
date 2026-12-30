import { screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { renderApp } from '../test/renderApp';

const ATTEMPT = {
  id: 4,
  code: 'return 3',
  test_input: 'abba',
  expected: '2',
  actual: '3',
  error: null,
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
