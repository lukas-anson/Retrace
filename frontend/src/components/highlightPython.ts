export type TokenKind =
  'keyword' | 'builtin' | 'self' | 'definition' | 'decorator' | 'string' | 'number' | 'comment' | 'plain';

export interface Token {
  kind: TokenKind;
  text: string;
}

// prettier-ignore
const KEYWORDS = new Set([
  'False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def', 'del',
  'elif', 'else', 'except', 'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'match',
  'case', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield',
]);

// prettier-ignore
const BUILTINS = new Set([
  'abs', 'all', 'any', 'bool', 'deque', 'defaultdict', 'dict', 'enumerate', 'filter', 'float', 'heapq', 'int',
  'isinstance', 'len', 'list', 'map', 'max', 'min', 'object', 'print', 'range', 'reversed', 'set', 'sorted', 'str',
  'sum', 'super', 'tuple', 'zip', 'List', 'Optional', 'Dict', 'Set', 'Tuple',
]);

// Order matters: comments and strings must win before anything inside them is read as code.
// Unterminated strings run to the end of the line (or of the code, for triple quotes) so
// half-typed input still highlights sensibly.
const TOKEN_PATTERNS: [TokenKind | 'identifier', RegExp][] = [
  ['comment', /#[^\n]*/y],
  ['string', /[rRbBuUfF]{0,2}("""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$))/y],
  ['string', /[rRbBuUfF]{0,2}("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)/y],
  ['number', /(?:0[xXoObB][\da-fA-F_]+|\d[\d_]*(?:\.\d*)?(?:[eE][+-]?\d+)?j?)(?![\w])/y],
  ['decorator', /@[A-Za-z_][\w.]*/y],
  ['identifier', /[A-Za-z_]\w*/y],
  ['plain', /\s+|[^\w\s"'#@]+|./y],
];

function classifyIdentifier(word: string, previousWord: string | undefined): TokenKind {
  if (previousWord === 'def' || previousWord === 'class') return 'definition';
  if (KEYWORDS.has(word)) return 'keyword';
  if (word === 'self' || word === 'cls') return 'self';
  if (BUILTINS.has(word)) return 'builtin';
  return 'plain';
}

export function tokenizePython(code: string): Token[] {
  const tokens: Token[] = [];
  let position = 0;
  let previousWord: string | undefined;

  while (position < code.length) {
    for (const [kind, pattern] of TOKEN_PATTERNS) {
      pattern.lastIndex = position;
      const match = pattern.exec(code);
      if (!match) continue;
      const text = match[0];
      if (kind === 'identifier') {
        tokens.push({ kind: classifyIdentifier(text, previousWord), text });
        previousWord = text;
      } else {
        tokens.push({ kind, text });
        if (kind !== 'plain' || text.trim() !== '') previousWord = undefined;
      }
      position += text.length;
      break;
    }
  }
  return tokens;
}

/** Splits tokens at newlines so each line can be rendered on its own, e.g. with a gutter. */
export function tokenizePythonLines(code: string): Token[][] {
  const lines: Token[][] = [[]];
  for (const token of tokenizePython(code)) {
    token.text.split('\n').forEach((piece, index) => {
      if (index > 0) lines.push([]);
      if (piece) lines[lines.length - 1].push({ kind: token.kind, text: piece });
    });
  }
  return lines;
}
