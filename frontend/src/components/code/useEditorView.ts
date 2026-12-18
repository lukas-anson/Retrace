import { EditorState, type Extension } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { useEffect, useRef, useState } from 'react';

/**
 * Mounts a CodeMirror view once and tears it down on unmount. CodeMirror owns its DOM and
 * state, so React never re-renders it: later prop changes go in as transactions instead.
 */
export function useEditorView(initialDoc: string, createExtensions: () => Extension) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<EditorView | null>(null);
  const setup = useRef({ initialDoc, createExtensions });

  useEffect(() => {
    if (!containerRef.current) return;
    const { initialDoc: doc, createExtensions: create } = setup.current;
    const created = new EditorView({
      state: EditorState.create({ doc, extensions: create() }),
      parent: containerRef.current,
    });
    setView(created);
    return () => created.destroy();
  }, []);

  return { containerRef, view };
}

/** Replaces the document when the prop no longer matches it (e.g. new code loaded from the API). */
export function useSyncedDoc(view: EditorView | null, value: string) {
  useEffect(() => {
    if (!view || view.state.doc.toString() === value) return;
    view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: value } });
  }, [view, value]);
}
