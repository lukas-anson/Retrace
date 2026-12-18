import { describe, expect, it } from 'vitest';
import { tokenizePythonLines } from './highlightPython';

const kinds = (code: string) =>
  tokenizePythonLines(code).map((line) =>
    line.filter((token) => token.kind !== 'plain').map((t) => `${t.kind}:${t.text}`),
  );

describe('tokenizePythonLines', () => {
  it('colours a typical solution line by line', () => {
    expect(kinds('def f(self, s):\n    return len(s) + 1  # done')).toEqual([
      ['keyword:def', 'definition:f', 'self:self'],
      ['keyword:return', 'builtin:len', 'number:1', 'comment:# done'],
    ]);
  });

  it('does not read code inside strings, even across lines', () => {
    expect(kinds('x = """if\nfor"""\ny = "def"')).toEqual([['string:"""if'], ['string:for"""'], ['string:"def"']]);
  });
});
