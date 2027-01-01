import { countColumn, type EditorState, type Extension, type Range } from '@codemirror/state';
import { Decoration, EditorView, type DecorationSet } from '@codemirror/view';

const CONTINUATION_INDENT = 4;
// The theme's own left padding for a line.
const LINE_PADDING = '6px';

/** Moves the whole line right, then pulls its first row back, so only the wrapped rows look indented. */
function indentWrappedRows({ doc, tabSize }: EditorState): DecorationSet {
  const decorations: Range<Decoration>[] = [];
  for (let number = 1; number <= doc.lines; number++) {
    const { from, text } = doc.line(number);
    const leadingSpace = text.slice(0, text.length - text.trimStart().length);
    const indent = countColumn(leadingSpace, tabSize) + CONTINUATION_INDENT;
    const style = `padding-left: calc(${LINE_PADDING} + ${indent}ch); text-indent: -${indent}ch`;
    decorations.push(Decoration.line({ attributes: { style } }).range(from));
  }
  return Decoration.set(decorations);
}

/** Wraps long lines under their own indentation, since in Python a row at the left edge looks like a new statement. */
export const wrapLines: Extension = [
  EditorView.lineWrapping,
  EditorView.decorations.compute(['doc'], indentWrappedRows),
];
