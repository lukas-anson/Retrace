import { EditorState } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { pythonBase } from './code/pythonSetup';
import { useEditorView, useSyncedDoc } from './code/useEditorView';
import styles from './CodeView.module.css';

export function CodeView({ code }: { code: string }) {
  const { containerRef, view } = useEditorView(code, () => [
    pythonBase,
    EditorState.readOnly.of(true),
    EditorView.editable.of(false),
    EditorView.contentAttributes.of({ 'aria-label': 'Code' }),
  ]);
  useSyncedDoc(view, code);

  return <div ref={containerRef} className={styles.code} />;
}
