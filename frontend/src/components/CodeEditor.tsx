import { useRef, type KeyboardEvent } from 'react';
import { tokenizePython } from './highlightPython';
import { PythonTokens } from './PythonTokens';
import styles from './CodeEditor.module.css';

interface CodeEditorProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLTextAreaElement>) => void;
  placeholder?: string;
  rows?: number;
}

// The textarea does the editing with transparent text; the <pre> behind it draws the colours.
// Both share font, padding and wrapping, so every character lines up with its coloured twin.
export function CodeEditor({ id, value, onChange, onKeyDown, placeholder, rows = 10 }: CodeEditorProps) {
  const highlightRef = useRef<HTMLPreElement>(null);

  const syncScroll = (textarea: HTMLTextAreaElement) => {
    if (!highlightRef.current) return;
    highlightRef.current.scrollTop = textarea.scrollTop;
    highlightRef.current.scrollLeft = textarea.scrollLeft;
  };

  return (
    <div className={styles.editor}>
      <pre ref={highlightRef} aria-hidden="true" className={styles.highlight}>
        <PythonTokens tokens={tokenizePython(value)} />
        {/* A trailing newline in a textarea adds a line; a <pre> needs a character to do the same. */}
        {'\n '}
      </pre>
      <textarea
        id={id}
        rows={rows}
        wrap="off"
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        className={styles.input}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={onKeyDown}
        onScroll={(event) => syncScroll(event.currentTarget)}
      />
    </div>
  );
}
