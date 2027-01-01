import { EditorState, StateEffect, StateField } from '@codemirror/state';
import { Decoration, EditorView, type DecorationSet } from '@codemirror/view';
import { useEffect } from 'react';
import { pythonBase } from './code/pythonSetup';
import { useEditorView, useSyncedDoc } from './code/useEditorView';
import { wrapLines } from './code/wrapLines';
import styles from './CodeView.module.css';

interface Highlight {
  /** Starts at 1. */
  line: number | undefined;
  tone: 'current' | 'bug';
}

const setHighlight = StateEffect.define<Highlight>();

const highlightField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(decorations, { state, effects, changes }) {
    for (const effect of effects) {
      if (!effect.is(setHighlight)) continue;
      const { line, tone } = effect.value;
      if (line === undefined || line > state.doc.lines) return Decoration.none;
      const decoration = Decoration.line({ class: styles[tone], attributes: { 'aria-current': 'step' } });
      return Decoration.set(decoration.range(state.doc.line(line).from));
    }
    return decorations.map(changes);
  },
  provide: (field) => EditorView.decorations.from(field),
});

/** Scrolls only the code. CodeMirror's own scrollIntoView would move the whole page too. */
function showLine(view: EditorView, line: number) {
  if (line > view.state.doc.lines) return;
  // Waits for CodeMirror to measure, because until then its line heights are only estimates.
  view.requestMeasure({
    key: showLine,
    read: () => {
      const block = view.lineBlockAt(view.state.doc.line(line).from);
      const top = block.top + view.documentPadding.top;
      const bottom = top + block.height;
      const { scrollTop, clientHeight } = view.scrollDOM;
      const isVisible = top >= scrollTop && bottom <= scrollTop + clientHeight;
      return isVisible ? scrollTop : top - clientHeight / 2;
    },
    write: (scrollTop) => {
      view.scrollDOM.scrollTop = scrollTop;
    },
  });
}

interface CodeViewProps {
  code: string;
  highlightedLine?: number;
  tone?: Highlight['tone'];
}

export function CodeView({ code, highlightedLine, tone = 'current' }: CodeViewProps) {
  const { containerRef, view } = useEditorView(code, () => [
    pythonBase,
    wrapLines,
    highlightField,
    EditorState.readOnly.of(true),
    EditorView.editable.of(false),
    EditorView.contentAttributes.of({ 'aria-label': 'Code' }),
  ]);
  useSyncedDoc(view, code);

  useEffect(() => {
    if (!view) return;
    view.dispatch({ effects: setHighlight.of({ line: highlightedLine, tone }) });
    if (highlightedLine !== undefined) showLine(view, highlightedLine);
  }, [view, code, highlightedLine, tone]);

  return <div ref={containerRef} className={styles.code} />;
}
