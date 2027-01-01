export interface ChatMessage {
  role: 'student' | 'coach';
  text: string;
}

export interface NewAttempt {
  code: string;
  test_input: string;
  expected: string;
}

export interface Closeness {
  /** From 0 to 100. */
  score: number;
  approach: 'wrong' | 'partial' | 'slow' | 'right';
  code: 'mostly_wrong' | 'several_fixes' | 'one_fix' | 'correct';
}

export interface AttemptSummary {
  id: number;
  title: string;
  test_input: string;
  opened_level: number;
  closeness: Closeness | null;
  created_at: string;
}

export interface Attempt extends NewAttempt {
  id: number;
  title: string;
  actual: string | null;
  error: string | null;
  created_at: string;
  mistake_type: string | null;
  opened_hints: string[];
  messages: ChatMessage[];
  closeness: Closeness | null;
  visualization_status: 'none' | 'building' | 'ready';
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

export async function listAttempts(): Promise<AttemptSummary[]> {
  const response = await fetch('/api/attempts');
  if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
  return response.json();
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

export interface Variable {
  type: string;
  text: string;
  value: unknown;
}

export interface Call {
  id: number;
  function: string;
  line: number;
  variables: Record<string, Variable>;
}

export interface TreeNode {
  value: string;
  links: Record<string, string | null>;
}

export interface Step {
  event: 'call' | 'line' | 'return' | 'error';
  line: number;
  taken: boolean | null;
  returned: Variable | null;
  error: string | null;
  stack: Call[];
  nodes: Record<string, TreeNode>;
}

export interface Structure {
  view: 'tree' | 'graph' | 'grid' | 'linked_list' | 'array' | 'none';
  source: string | null;
  current: string[];
  visited: string | null;
  frontier: string | null;
  window: string[];
}

export interface Visualization {
  structure: Structure;
  steps: Step[];
  notes: string[];
  key_steps: number[];
  bug_step: number | null;
  is_complete: boolean;
}

export async function createVisualization(attemptId: number): Promise<Visualization> {
  const response = await fetch(`/api/attempts/${attemptId}/visualization`, { method: 'POST' });
  if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
  return response.json();
}
