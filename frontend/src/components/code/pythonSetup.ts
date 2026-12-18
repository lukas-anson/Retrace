import { python } from '@codemirror/lang-python';
import { codeFolding, foldGutter, HighlightStyle, indentUnit, syntaxHighlighting } from '@codemirror/language';
import { EditorState, type Extension } from '@codemirror/state';
import { EditorView, lineNumbers } from '@codemirror/view';
import { tags } from '@lezer/highlight';
import { indentationMarkers } from '@replit/codemirror-indentation-markers';

// No amber or orange: those colours mean "mistake" everywhere else in the app.
const retraceHighlight = HighlightStyle.define([
  { tag: [tags.keyword, tags.controlKeyword, tags.definitionKeyword, tags.moduleKeyword], color: '#c4a7ff' },
  { tag: [tags.bool, tags.null], color: '#c4a7ff' },
  { tag: [tags.function(tags.definition(tags.variableName)), tags.definition(tags.className)], color: '#8fb8ff' },
  { tag: [tags.standard(tags.variableName), tags.className, tags.typeName], color: '#7fc8e8' },
  { tag: tags.self, color: '#e6a3c9' },
  { tag: [tags.string, tags.special(tags.string)], color: '#a8d8a0' },
  { tag: tags.number, color: '#f0b8d8' },
  { tag: tags.comment, color: '#6b7383', fontStyle: 'italic' },
  { tag: tags.meta, color: '#7fc8e8' },
]);

const retraceTheme = EditorView.theme(
  {
    '&': { backgroundColor: 'transparent', color: 'var(--text)', fontSize: '13px' },
    '&.cm-focused': { outline: 'none' },
    '.cm-scroller': { fontFamily: 'var(--font-mono)', lineHeight: '1.85' },
    '.cm-content': { padding: '10px 0', caretColor: 'var(--text)' },
    '.cm-cursor': { borderLeftColor: 'var(--text)' },
    '.cm-line': { padding: '0 16px 0 6px' },
    '.cm-gutters': { backgroundColor: 'transparent', border: 'none', color: 'var(--text-gutter)' },
    '.cm-lineNumbers .cm-gutterElement': { minWidth: '32px', padding: '0 4px 0 10px' },
    '.cm-foldGutter .cm-gutterElement': { width: '14px', color: 'var(--text-faint)', cursor: 'pointer' },
    '.cm-foldPlaceholder': {
      backgroundColor: 'var(--panel-raised)',
      border: '1px solid var(--border-strong)',
      color: 'var(--text-muted)',
      padding: '0 6px',
    },
    '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection': {
      backgroundColor: 'rgba(122, 162, 255, 0.3)',
    },
    '.cm-placeholder': { color: 'var(--text-faint)' },
  },
  { dark: true },
);

// Hollow chevrons only show on hover, like VS Code, so the gutter stays quiet.
const quietFoldGutter = foldGutter({
  markerDOM(isOpen) {
    const marker = document.createElement('span');
    marker.textContent = isOpen ? '⌄' : '›';
    marker.className = isOpen ? 'cm-foldOpen' : 'cm-foldClosed';
    return marker;
  },
});

const foldMarkerVisibility = EditorView.theme({
  '.cm-foldOpen': { opacity: 0, transition: 'opacity 120ms' },
  '.cm-gutters:hover .cm-foldOpen': { opacity: 1 },
});

export const pythonBase: Extension = [
  python(),
  indentUnit.of('    '),
  EditorState.tabSize.of(4),
  syntaxHighlighting(retraceHighlight),
  lineNumbers(),
  codeFolding(),
  quietFoldGutter,
  foldMarkerVisibility,
  indentationMarkers({
    colors: { light: '#2a2f38', dark: '#2a2f38', activeLight: '#3a414d', activeDark: '#3a414d' },
  }),
  retraceTheme,
];
