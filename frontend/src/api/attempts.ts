export interface ChatMessage {
  role: 'student' | 'coach';
  text: string;
}

export interface NewAttempt {
  code: string;
  test_input: string;
  expected: string;
}

export interface Attempt extends NewAttempt {
  id: number;
  actual: string | null;
  error: string | null;
  created_at: string;
  mistake_type: string | null;
  opened_hints: string[];
  messages: ChatMessage[];
}

async function readAttempt(response: Response): Promise<Attempt> {
  if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
  return response.json();
}

export async function createAttempt(attempt: NewAttempt): Promise<Attempt> {
  const response = await fetch('/api/attempts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(attempt),
  });
  return readAttempt(response);
}

export async function getAttempt(id: string): Promise<Attempt> {
  return readAttempt(await fetch(`/api/attempts/${id}`));
}

export async function openHint(attemptId: number, level: number): Promise<Attempt> {
  const response = await fetch(`/api/attempts/${attemptId}/hints`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ level }),
  });
  return readAttempt(response);
}

export async function* sendMessage(attemptId: number, text: string): AsyncGenerator<string> {
  const response = await fetch(`/api/attempts/${attemptId}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });
  if (!response.ok || !response.body) throw new Error(`Request failed with status ${response.status}`);

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  while (true) {
    const { done, value } = await reader.read();
    if (done) return;
    yield value;
  }
}
