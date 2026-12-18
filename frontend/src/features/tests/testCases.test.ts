import { describe, expect, it } from 'vitest';
import type { TestCase } from '../../api/types';
import { outcomeOf, parseInput } from './testCases';

const testCase = (got: string, expected: string): TestCase => ({
  id: 't',
  input: 'x',
  got,
  expected,
  visualization: 'idle',
});

describe('parseInput', () => {
  it.each([
    ['abba', 'abba'],
    ['"abba"', 'abba'],
    ["'abba'", 'abba'],
    ['s = "abba"', 'abba'],
    ['  abba  ', 'abba'],
    ['""', ''],
  ])('reads %s as %s', (raw, parsed) => {
    expect(parseInput(raw)).toBe(parsed);
  });

  it('keeps a lone quote as data', () => {
    expect(parseInput('"')).toBe('"');
  });
});

describe('outcomeOf', () => {
  it('passes when got matches expected', () => expect(outcomeOf(testCase('2', '2'))).toBe('pass'));
  it('fails when they differ', () => expect(outcomeOf(testCase('3', '2'))).toBe('fail'));
  it('is unchecked without an expected value', () => expect(outcomeOf(testCase('3', ''))).toBe('unchecked'));
});
