import { foldedRanges, foldEffect } from '@codemirror/language';
import { EditorView } from '@codemirror/view';
import { act, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CodeView } from './CodeView';

const CODE = 'def f(s):\n    for ch in s:\n        print(ch)\n    return 0';

function editorIn(container: HTMLElement) {
  const view = EditorView.findFromDOM(container.querySelector<HTMLElement>('.cm-editor')!);
  if (!view) throw new Error('CodeMirror did not mount');
  return view;
}

describe('CodeView', () => {
  it('opens a collapsed block when the highlighted line moves inside it', () => {
    const { container, rerender } = render(<CodeView code={CODE} highlightedLine={1} />);
    const view = editorIn(container);

    act(() => {
      view.dispatch({ effects: foldEffect.of({ from: view.state.doc.line(2).to, to: view.state.doc.line(3).to }) });
    });
    expect(foldedRanges(view.state).size).toBe(1);

    rerender(<CodeView code={CODE} highlightedLine={3} />);

    expect(foldedRanges(view.state).size).toBe(0);
    expect(container.querySelector('[aria-current="step"]')).toHaveTextContent('print(ch)');
  });
});
