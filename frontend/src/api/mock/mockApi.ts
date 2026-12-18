import type { RetraceApi } from '../client';
import type { Attempt, CoachState, Hint, Progress, TestCase } from '../types';
import { runSample, SAMPLE_CODE, traceSample } from './slidingWindow';

/** The real build takes up to ~30 s (sandbox run plus Claude's notes); short here for demos. */
export const MOCK_BUILD_MS = 4000;

const HINTS: Hint[] = [
  {
    level: 1,
    label: 'hint 1 · pattern',
    text: 'This is a variable-size window. Can its left edge ever move left?',
    citations: [
      { problemTitle: 'Permutation in String', date: 'Dec 9' },
      { problemTitle: 'Minimum Window Substring', date: 'Dec 3' },
    ],
  },
  {
    level: 2,
    label: 'hint 2 · the bug',
    text: 'Trace "abba" through line 6. When the last a arrives, left is 2, and the line sets it to 1.',
    citations: [],
  },
  {
    level: 3,
    label: 'hint 3 · the fix, in words',
    text: 'Left should only move forward. On a repeat, keep the larger of where left is now and one past the repeat’s last position.',
    citations: [],
  },
];

const PROGRESS: Progress = {
  errorTypes: [
    'wrong approach',
    'wrong data structure',
    'off-by-one',
    'missed edge case',
    'state update',
    'initialization',
    'too slow',
    'misread',
  ],
  rows: [
    { pattern: 'Sliding Window', counts: [0, 0, 1, 0, 3, 0, 0, 0] },
    { pattern: 'Graphs', counts: [2, 0, 0, 0, 0, 0, 1, 0] },
    { pattern: 'Binary Search', counts: [0, 0, 2, 1, 0, 0, 0, 0] },
    { pattern: 'Two Pointers', counts: [0, 0, 1, 2, 0, 0, 0, 0] },
    { pattern: 'Trees', counts: [0, 0, 0, 1, 1, 1, 0, 0] },
    { pattern: 'Stack', counts: [0, 1, 0, 0, 0, 0, 1, 0] },
    { pattern: 'Arrays & Hashing', counts: [0, 1, 0, 0, 0, 0, 0, 1] },
    { pattern: 'Linked List', counts: [0, 0, 0, 0, 1, 0, 0, 0] },
    { pattern: 'Heap / Priority Queue', counts: [0, 0, 0, 0, 0, 0, 1, 0] },
    { pattern: 'Backtracking', counts: [0, 0, 0, 1, 0, 0, 0, 0] },
  ],
  totalAttempts: 23,
  studyNext: {
    title: 'Sliding Window × state update',
    reason: '3 of 4 Sliding Window attempts moved the window edge wrongly. Untried problems that drill it:',
    problems: [
      { title: 'Longest Repeating Character Replacement', url: 'https://neetcode.io' },
      { title: 'Sliding Window Maximum', url: 'https://neetcode.io' },
    ],
  },
  recent: [
    { attemptId: 'sample', title: 'Longest Substring Without Repeating Characters', date: 'Dec 16', closeness: 64 },
    { attemptId: 'sample', title: 'Search in Rotated Sorted Array', date: 'Dec 15', closeness: 81 },
    { attemptId: 'sample', title: 'Course Schedule', date: 'Dec 14', closeness: 28 },
    { attemptId: 'sample', title: 'Daily Temperatures', date: 'Dec 12', closeness: 52 },
  ],
};

interface StoredTest extends Omit<TestCase, 'visualization'> {
  buildStartedAt: number | null;
}

interface StoredAttempt extends Omit<Attempt, 'tests'> {
  tests: StoredTest[];
  coach: CoachState;
}

/**
 * In-memory backend. Every attempt is the sample sliding-window attempt, since
 * identifying problems and running code are backend work. Each call to
 * createMockApi gets its own store, so tests never share state.
 */
export function createMockApi(now: () => number = Date.now): RetraceApi {
  const attempts = new Map<string, StoredAttempt>();
  let nextId = 1;

  const makeTest = (input: string, expected: string): StoredTest => ({
    id: `t${nextId++}`,
    input,
    expected,
    got: runSample(input),
    buildStartedAt: null,
  });

  const createSample = (id: string, failingInput: string, failingExpected: string) => {
    attempts.set(id, {
      id,
      problem: {
        title: 'Longest Substring Without Repeating Characters',
        url: 'https://neetcode.io',
        pattern: 'sliding window',
        difficulty: 'medium',
      },
      code: SAMPLE_CODE,
      closeness: { total: 64, approach: 72, code: 45 },
      bug: {
        line: 6,
        errorType: 'State update bug.',
        explanation: 'On a repeat, this can move left backwards, out of the window.',
      },
      tests: failingInput === '' ? [] : [makeTest(failingInput, failingExpected)],
      coach: {
        hintsShown: 1,
        thread: [
          {
            kind: 'coach',
            text: 'You had the right idea: a sliding window with a last-seen map. One line lets the window break.',
          },
          { kind: 'hint', hint: HINTS[0] },
        ],
      },
    });
  };
  createSample('sample', 'abba', '2');

  const find = (id: string): StoredAttempt => {
    const attempt = attempts.get(id);
    if (!attempt) throw new Error(`Attempt ${id} not found`);
    return attempt;
  };

  const findTest = (attempt: StoredAttempt, testId: string): StoredTest => {
    const test = attempt.tests.find((candidate) => candidate.id === testId);
    if (!test) throw new Error(`Test ${testId} not found on attempt ${attempt.id}`);
    return test;
  };

  const statusOf = (test: StoredTest): TestCase['visualization'] => {
    if (test.buildStartedAt === null) return 'idle';
    return now() - test.buildStartedAt >= MOCK_BUILD_MS ? 'ready' : 'building';
  };

  // Copies out of the store so callers can never mutate it, which a real network client guarantees.
  const toAttempt = ({ coach: _coach, tests, ...rest }: StoredAttempt): Attempt => ({
    ...structuredClone(rest),
    tests: tests.map((test) => {
      const { buildStartedAt: _buildStartedAt, ...publicFields } = test;
      return { ...publicFields, visualization: statusOf(test) };
    }),
  });

  return {
    async createAttempt({ failingInput, failingExpected }) {
      const id = `a${nextId++}`;
      createSample(id, failingInput, failingExpected);
      return { id };
    },
    async getAttempt(id) {
      return toAttempt(find(id));
    },
    async addTest(attemptId, input, expected) {
      const attempt = find(attemptId);
      attempt.tests.push(makeTest(input, expected));
      return toAttempt(attempt);
    },
    async removeTest(attemptId, testId) {
      const attempt = find(attemptId);
      attempt.tests = attempt.tests.filter((test) => test.id !== testId);
      return toAttempt(attempt);
    },
    async requestVisualization(attemptId, testId) {
      const attempt = find(attemptId);
      const test = findTest(attempt, testId);
      test.buildStartedAt ??= now();
      return toAttempt(attempt);
    },
    async getTrace(attemptId, testId) {
      const test = findTest(find(attemptId), testId);
      if (statusOf(test) !== 'ready') throw new Error(`Visualization for test ${testId} is not ready`);
      return {
        view: 'array-window',
        functionName: 'lengthOfLongestSubstring',
        input: test.input,
        steps: traceSample(test.input, test.expected),
      };
    },
    async getCoach(attemptId) {
      return structuredClone(find(attemptId).coach);
    },
    async revealNextHint(attemptId) {
      const { coach } = find(attemptId);
      const next = HINTS[coach.hintsShown];
      if (next) {
        coach.hintsShown += 1;
        coach.thread.push({ kind: 'hint', hint: next });
      }
      return structuredClone(coach);
    },
    async sendMessage(attemptId, text) {
      const { coach } = find(attemptId);
      coach.thread.push(
        { kind: 'me', text },
        {
          kind: 'coach',
          text: `Mock reply. The real coach answers from this attempt and your past mistakes, no further than hint ${coach.hintsShown}.`,
        },
      );
      return structuredClone(coach);
    },
    async getProgress() {
      return structuredClone(PROGRESS);
    },
  };
}
