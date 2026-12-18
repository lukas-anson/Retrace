import type { TraceStep, TraceVariable } from '../types';

// Mock-only stand-in for the sandbox. It mirrors the sample attempt's Python line
// for line, bug included, so every output and trace matches what the real code
// would produce. The backend replaces this with sys.settrace in a container.

export const SAMPLE_CODE = `def lengthOfLongestSubstring(self, s):
    seen = {}
    left = best = 0
    for right, ch in enumerate(s):
        if ch in seen:
            left = seen[ch] + 1
        seen[ch] = right
        best = max(best, right - left + 1)
    return best`;

export function runSample(s: string): string {
  const finalStep = traceSample(s, '').at(-1);
  if (finalStep?.returned == null) throw new Error('A trace always ends with a return step');
  return finalStep.returned;
}

const quote = (text: string) => `"${text}"`;
const hasRepeat = (text: string) => new Set(text).size !== text.length;
const showSeen = (seen: Map<string, number>) =>
  `{${Array.from(seen, ([key, value]) => `'${key}': ${value}`).join(', ')}}`;

interface State {
  seen: Map<string, number>;
  left: number | null;
  best: number | null;
  right: number | null;
  ch: string | null;
}

function variablesOf(state: State): TraceVariable[] {
  const show = (value: number | null) => (value === null ? '—' : String(value));
  return [
    { name: 'left', value: show(state.left) },
    { name: 'right', value: show(state.right) },
    { name: 'ch', value: state.ch === null ? '—' : `'${state.ch}'` },
    { name: 'best', value: show(state.best) },
    { name: 'seen', value: showSeen(state.seen) },
  ];
}

/** Records the state after each line runs. Notes are templates; in the app Claude writes them. */
export function traceSample(s: string, expected: string): TraceStep[] {
  const steps: TraceStep[] = [];
  const state: State = { seen: new Map(), left: null, best: null, right: null, ch: null };
  const push = (line: number, note: string, isBug = false, returned: string | null = null) => {
    const window = state.right === null || state.left === null ? null : { left: state.left, right: state.right };
    steps.push({ line, note, isBug, variables: variablesOf(state), window, returned });
  };

  push(2, 'seen starts empty. It will map each character to the last index it was seen at.');
  state.left = 0;
  state.best = 0;
  push(3, 'left and best start at 0.');

  Array.from(s).forEach((ch, right) => {
    state.right = right;
    state.ch = ch;
    push(4, `right moves to ${right}, so ch is '${ch}'.`);

    const lastSeen = state.seen.get(ch);
    if (lastSeen === undefined) {
      push(5, `Is '${ch}' in seen? No, so left stays at ${state.left}.`);
    } else {
      push(5, `Is '${ch}' in seen? Yes, last seen at index ${lastSeen}.`);
      const oldLeft = state.left!;
      state.left = lastSeen + 1;
      const isMovedBack = state.left < oldLeft;
      push(
        6,
        isMovedBack
          ? `left moves back from ${oldLeft} to ${state.left}. seen['${ch}'] is from before the window started, so the window grows over characters it already dropped.`
          : `left moves forward to ${state.left}, just past the last '${ch}'.`,
        isMovedBack,
      );
    }

    state.seen.set(ch, right);
    push(7, `seen['${ch}'] is now ${right}.`);

    const windowText = s.slice(state.left!, right + 1);
    state.best = Math.max(state.best!, right - state.left! + 1);
    const isBroken = hasRepeat(windowText);
    push(
      8,
      isBroken
        ? `The window ${quote(windowText)} has a repeat, but its length ${windowText.length} still counts. best is ${state.best}.`
        : `The window ${quote(windowText)} has length ${windowText.length}. best is ${state.best}.`,
      isBroken,
    );
  });

  push(4, s.length === 0 ? 's is empty, so the loop never runs.' : 'The loop has reached the end of s.');

  const returned = String(state.best);
  const isFail = expected !== '' && returned !== expected;
  const note = isFail
    ? `Returns ${returned}. Expected ${expected}.`
    : expected === ''
      ? `Returns ${returned}.`
      : `Returns ${returned}, as expected.`;
  push(9, note, isFail, returned);
  return steps;
}
