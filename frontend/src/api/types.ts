export type Difficulty = 'easy' | 'medium' | 'hard';

export interface Problem {
  title: string;
  url: string;
  pattern: string;
  difficulty: Difficulty;
}

export interface Closeness {
  total: number;
  approach: number;
  code: number;
}

export interface BugAnnotation {
  line: number;
  errorType: string;
  explanation: string;
}

export type VisualizationStatus = 'idle' | 'building' | 'ready';

export interface TestCase {
  id: string;
  /** The raw input value, e.g. abba for s = "abba". */
  input: string;
  /** Empty when the user gave no expected output. */
  expected: string;
  /** What the pasted code returned, as run in the sandbox. */
  got: string;
  visualization: VisualizationStatus;
}

export type TestOutcome = 'pass' | 'fail' | 'unchecked';

export interface Attempt {
  id: string;
  problem: Problem;
  code: string;
  closeness: Closeness;
  bug: BugAnnotation;
  tests: TestCase[];
}

export interface PastMistake {
  problemTitle: string;
  date: string;
}

export interface Hint {
  level: 1 | 2 | 3;
  label: string;
  text: string;
  citations: PastMistake[];
}

export type ThreadItem = { kind: 'coach'; text: string } | { kind: 'me'; text: string } | { kind: 'hint'; hint: Hint };

export interface CoachState {
  hintsShown: number;
  thread: ThreadItem[];
}

export interface TraceVariable {
  name: string;
  value: string;
}

export interface TraceStep {
  line: number;
  note: string;
  isBug: boolean;
  variables: TraceVariable[];
  /** Inclusive window bounds, or null before the loop starts. */
  window: { left: number; right: number } | null;
  /** Set on the final step, when the function returns. */
  returned: string | null;
}

export interface Trace {
  view: 'array-window';
  functionName: string;
  input: string;
  steps: TraceStep[];
}

export interface HeatmapRow {
  pattern: string;
  counts: number[];
}

export interface Progress {
  errorTypes: string[];
  rows: HeatmapRow[];
  totalAttempts: number;
  studyNext: { title: string; reason: string; problems: { title: string; url: string }[] };
  recent: { attemptId: string; title: string; date: string; closeness: number }[];
}

export interface NewAttempt {
  code: string;
  failingInput: string;
  failingExpected: string;
}
