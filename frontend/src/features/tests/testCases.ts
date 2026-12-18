import type { TestCase, TestOutcome } from '../../api/types';

export function outcomeOf(test: TestCase): TestOutcome {
  if (test.expected === '') return 'unchecked';
  return test.got === test.expected ? 'pass' : 'fail';
}

/** Shows an input the way Python would print the string literal. */
export function formatInput(input: string): string {
  return JSON.stringify(input);
}

/** Accepts abba, "abba", 'abba' or s = "abba" and returns abba. */
export function parseInput(raw: string): string {
  const text = raw.trim().replace(/^s\s*=\s*/, '');
  const quote = text[0];
  const isQuoted = (quote === '"' || quote === "'") && text.length >= 2 && text.at(-1) === quote;
  return isQuoted ? text.slice(1, -1) : text;
}

export const OUTCOME_ICON: Record<TestOutcome, string> = { pass: '✓', fail: '✗', unchecked: '–' };
export const OUTCOME_LABEL: Record<TestOutcome, string> = {
  pass: 'Passes',
  fail: 'Fails',
  unchecked: 'No expected output',
};
