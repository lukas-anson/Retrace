import { describe, expect, it } from 'vitest';
import { parseInput } from './testCases';

describe('parseInput', () => {
  it.each([
    ['abba', 'abba'],
    ['"abba"', 'abba'],
    ["'abba'", 'abba'],
    ['s = "abba"', 'abba'],
    ['""', ''],
  ])('reads %s as %s', (raw, parsed) => {
    expect(parseInput(raw)).toBe(parsed);
  });
});
