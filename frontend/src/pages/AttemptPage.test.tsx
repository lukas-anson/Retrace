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
  messages: [],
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

const CHATTING_ATTEMPT = { ...ATTEMPT, opened_hints: ['Think about the window.'] };

async function sendChatMessage(reply: ReadableStream<Uint8Array>) {
  vi.stubGlobal('fetch', async (_url: string, options?: RequestInit) =>
    options?.method === 'POST' ? new Response(reply) : Response.json(CHATTING_ATTEMPT),
  );
  renderApp('/attempts/4');
  await userEvent.type(await screen.findByLabelText('Message to the coach'), 'Where do I start?{Enter}');
}

it('shows the coach’s reply as it arrives', async () => {
  let stream!: ReadableStreamDefaultController<Uint8Array>;
  await sendChatMessage(new ReadableStream({ start: (controller) => void (stream = controller) }));
  expect(await screen.findByText('Thinking…')).toBeInTheDocument();

  stream.enqueue(new TextEncoder().encode('Trace the '));
  expect(await screen.findByText(/Trace the/)).toBeInTheDocument();

  stream.enqueue(new TextEncoder().encode('whole test.'));
  stream.close();
  expect(await screen.findByText(/Trace the whole test\./)).toBeInTheDocument();
  expect(screen.getByText('Where do I start?')).toBeInTheDocument();
});

it('gives the message back when the reply breaks off', async () => {
  let stream!: ReadableStreamDefaultController<Uint8Array>;
  await sendChatMessage(new ReadableStream({ start: (controller) => void (stream = controller) }));
  stream.enqueue(new TextEncoder().encode('Trace the '));
  await screen.findByText(/Trace the/);
  stream.error(new TypeError('network error'));

  expect(await screen.findByRole('alert')).toHaveTextContent('Send your message again');
  expect(screen.queryByText(/Trace the/)).not.toBeInTheDocument();
  expect(screen.getByLabelText('Message to the coach')).toHaveValue('Where do I start?');
});

it('steps through the recorded code', async () => {
  const stepWith = (left: number, line: number) => ({
    event: 'line',
    line,
    taken: null,
    returned: null,
    error: null,
    stack: [
      {
        id: 1,
        function: 'longest',
        line,
        variables: {
          s: { type: 'str', text: "'ab'", value: 'ab' },
          left: { type: 'int', text: String(left), value: left },
        },
      },
    ],
  });
  const visualization = {
    structure: { view: 'array', source: 's', current: ['left'], visited: null, frontier: null, window: [] },
    steps: [stepWith(0, 1), stepWith(1, 1), stepWith(2, 1)],
    notes: ['Starts at 0.', 'Left moves to 1.', 'Left runs off the end.'],
    key_steps: [3],
    bug_step: 3,
    is_complete: true,
  };
  vi.stubGlobal('fetch', async (url: string) =>
    Response.json(url.endsWith('/visualization') ? visualization : { ...ATTEMPT, opened_hints: ['one', 'two'] }),
  );

  const { user } = renderApp('/attempts/4');
  await user.click(await screen.findByRole('button', { name: 'Show it step by step' }));
  expect(await screen.findByText('Starts at 0.')).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'Next →' }));
  expect(screen.getByText('Left moves to 1.')).toBeInTheDocument();

  await user.keyboard('{ArrowRight}{ArrowRight}');
  expect(screen.getByText('Left runs off the end.')).toBeInTheDocument();
  expect(screen.getByText('left = 2 (outside s)')).toBeInTheDocument();
  expect(screen.getByText('Step 3 of 3')).toBeInTheDocument();
});
