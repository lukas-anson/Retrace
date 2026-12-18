import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { bracketMatching, indentOnInput } from '@codemirror/language';
import { Prec } from '@codemirror/state';
import { drawSelection, EditorView, keymap, placeholder as placeholderText } from '@codemirror/view';
import { useEffect, useRef } from 'react';
import { pythonBase } from './code/pythonSetup';
import { useEditorView, useSyncedDoc } from './code/useEditorView';
import styles from './CodeEditor.module.css';

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  ariaLabel: string;
  placeholder?: string;
}

export function CodeEditor({ value, onChange, onSubmit, ariaLabel, placeholder }: CodeEditorProps) {
  // The view is built once, so its listeners read the latest callbacks through refs.
  const callbacks = useRef({ onChange, onSubmit });
  useEffect(() => {
    callbacks.current = { onChange, onSubmit };
  });

  const { containerRef, view } = useEditorView(value, () => [
    pythonBase,
    history(),
    // CodeMirror's own cursor: the browser caret would stretch to the multi-line placeholder.
    drawSelection(),
    indentOnInput(),
    bracketMatching(),
    Prec.high(
      keymap.of([
        {
          key: 'Mod-Enter',
          run: () => {
            callbacks.current.onSubmit?.();
            return true;
          },
        },
      ]),
    ),
    // Tab indents instead of leaving the editor; Escape then Tab still moves focus on.
    keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
    placeholderText(placeholder ?? ''),
    EditorView.contentAttributes.of({ 'aria-label': ariaLabel }),
    EditorView.updateListener.of((update) => {
      if (update.docChanged) callbacks.current.onChange(update.state.doc.toString());
    }),
  ]);
  useSyncedDoc(view, value);

  return <div ref={containerRef} className={styles.editor} />;
}
