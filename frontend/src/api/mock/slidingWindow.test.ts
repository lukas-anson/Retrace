import { describe, expect, it } from 'vitest';
import { runSample, traceSample } from './slidingWindow';

describe('the sample attempt (buggy sliding window)', () => {
  it('returns the wrong answer for "abba", like the pasted Python', () => {
    expect(runSample('abba')).toBe('3');
  });

  it('flags the step where left moves backwards on line 6', () => {
    const bugSteps = traceSample('abba', '2').filter((step) => step.isBug);
    expect(bugSteps[0]).toMatchObject({ line: 6, window: { left: 1, right: 3 } });
  });
});
