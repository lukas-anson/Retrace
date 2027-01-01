import { EditorState, StateEffect, StateField } from '@codemirror/state';
import { Decoration, EditorView, type DecorationSet } from '@codemirror/view';
import { useEffect } from 'react';
import { pythonBase } from './code/pythonSetup';
import { useEditorView, useSyncedDoc } from './code/useEditorView';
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

interface CodeViewProps {
  code: string;
  highlightedLine?: number;
  tone?: Highlight['tone'];
}

export function CodeView({ code, highlightedLine, tone = 'current' }: CodeViewProps) {
  const { containerRef, view } = useEditorView(code, () => [
    pythonBase,
    highlightField,
    EditorState.readOnly.of(true),
    EditorView.editable.of(false),
    EditorView.contentAttributes.of({ 'aria-label': 'Code' }),
  ]);
  useSyncedDoc(view, code);

  useEffect(() => {
    view?.dispatch({ effects: setHighlight.of({ line: highlightedLine, tone }) });
  }, [view, code, highlightedLine, tone]);

  return <div ref={containerRef} className={styles.code} />;
}
