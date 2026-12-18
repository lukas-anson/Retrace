import { foldedRanges, unfoldEffect } from '@codemirror/language';
import { EditorState, StateEffect, StateField, type Range } from '@codemirror/state';
import { Decoration, EditorView, WidgetType, type DecorationSet } from '@codemirror/view';
import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { pythonBase } from './code/pythonSetup';
import { useEditorView, useSyncedDoc } from './code/useEditorView';
import styles from './CodeView.module.css';

type Tone = 'current' | 'mistake';

interface CodeViewProps {
  code: string;
  /** 1-based. */
  highlightedLine?: number;
  tone?: Tone;
  annotation?: ReactNode;
}

interface Highlight {
  line: number | undefined;
  tone: Tone;
  annotationHost: HTMLElement | null;
}

/** Hands CodeMirror a DOM node that React fills through a portal, so the note can be JSX. */
class AnnotationWidget extends WidgetType {
  readonly host: HTMLElement;
  constructor(host: HTMLElement) {
    super();
    this.host = host;
  }
  toDOM() {
    return this.host;
  }
  eq(other: AnnotationWidget) {
    return other.host === this.host;
  }
}

const setHighlight = StateEffect.define<Highlight>();

function decorationsFor(state: EditorState, { line, tone, annotationHost }: Highlight): DecorationSet {
  if (line === undefined || line < 1 || line > state.doc.lines) return Decoration.none;
  const { from, to } = state.doc.line(line);
  const decorations: Range<Decoration>[] = [
    Decoration.line({ class: styles[tone], attributes: { 'aria-current': 'step' } }).range(from),
  ];
  if (annotationHost) {
    decorations.push(
      Decoration.widget({ widget: new AnnotationWidget(annotationHost), block: true, side: 1 }).range(to),
    );
  }
  return Decoration.set(decorations);
}

const highlightField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(decorations, transaction) {
    for (const effect of transaction.effects) {
      if (effect.is(setHighlight)) return decorationsFor(transaction.state, effect.value);
    }
    return decorations.map(transaction.changes);
  },
  provide: (field) => EditorView.decorations.from(field),
});

/** Stepping into a collapsed block would hide the current line, so open whatever covers it. */
function unfoldAround(state: EditorState, line: number) {
  const position = state.doc.line(line).from;
  const effects: StateEffect<{ from: number; to: number }>[] = [];
  foldedRanges(state).between(position, position, (from, to) => {
    effects.push(unfoldEffect.of({ from, to }));
  });
  return effects;
}

export function CodeView({ code, highlightedLine, tone = 'current', annotation }: CodeViewProps) {
  const [annotationHost] = useState(() => {
    const host = document.createElement('div');
    host.className = styles.annotationHost;
    return host;
  });

  const { containerRef, view } = useEditorView(code, () => [
    pythonBase,
    highlightField,
    EditorState.readOnly.of(true),
    EditorView.editable.of(false),
    EditorView.contentAttributes.of({ 'aria-label': 'Code' }),
  ]);
  useSyncedDoc(view, code);

  const hasAnnotation = annotation !== undefined && annotation !== null;
  useEffect(() => {
    if (!view) return;
    const highlight = { line: highlightedLine, tone, annotationHost: hasAnnotation ? annotationHost : null };
    const effects: StateEffect<unknown>[] = [setHighlight.of(highlight)];
    const isLineInDoc =
      highlightedLine !== undefined && highlightedLine >= 1 && highlightedLine <= view.state.doc.lines;
    if (isLineInDoc) {
      effects.push(...unfoldAround(view.state, highlightedLine));
      effects.push(EditorView.scrollIntoView(view.state.doc.line(highlightedLine).from, { y: 'nearest' }));
    }
    view.dispatch({ effects });
  }, [view, code, highlightedLine, tone, hasAnnotation, annotationHost]);

  return (
    <>
      <div ref={containerRef} className={styles.code} />
      {hasAnnotation && createPortal(<div className={styles.annotation}>{annotation}</div>, annotationHost)}
    </>
  );
}
