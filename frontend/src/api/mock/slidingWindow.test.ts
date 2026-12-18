import { describe, expect, it } from 'vitest';
import { runSample, traceSample } from './slidingWindow';

describe('the sample attempt (buggy sliding window)', () => {
  it('returns the wrong answer for "abba", like the pasted Python', () => {
    expect(runSample('abba')).toBe('3');
  });

  it('returns correct answers when left never needs to move back', () => {
    expect(runSample('abcabcbb')).toBe('3');
    expect(runSample('pwwkew')).toBe('3');
    expect(runSample('')).toBe('0');
  });

  it('flags the step where left moves backwards on line 6', () => {
    const bugSteps = traceSample('abba', '2').filter((step) => step.isBug);
    expect(bugSteps[0]).toMatchObject({ line: 6, window: { left: 1, right: 3 } });
    expect(bugSteps[0].note).toContain('left moves back from 2 to 1');
  });

  it('flags nothing on a passing input', () => {
    expect(traceSample('abcabcbb', '3').some((step) => step.isBug)).toBe(false);
  });

  it('ends every trace with a return step', () => {
    const steps = traceSample('', '0');
    expect(steps.at(-1)).toMatchObject({ line: 9, returned: '0', isBug: false });
  });
});
