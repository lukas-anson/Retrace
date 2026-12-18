import type { ReactNode } from 'react';
import styles from './CodeView.module.css';

interface CodeViewProps {
  code: string;
  /** Line to highlight, 1-based. */
  highlightedLine?: number;
  tone?: 'current' | 'mistake';
  /** Rendered under the highlighted line. */
  annotation?: ReactNode;
}

export function CodeView({ code, highlightedLine, tone = 'current', annotation }: CodeViewProps) {
  return (
    <div className={styles.code}>
      {code.split('\n').map((text, index) => {
        const lineNumber = index + 1;
        const isHighlighted = lineNumber === highlightedLine;
        const lineClass = isHighlighted ? `${styles.line} ${styles[tone]}` : styles.line;
        return (
          <div key={lineNumber}>
            <div className={lineClass} aria-current={isHighlighted ? 'step' : undefined}>
              <span aria-hidden="true" className={styles.gutter}>
                {lineNumber}
              </span>
              <span className={styles.text}>{text}</span>
            </div>
            {isHighlighted && annotation && <div className={styles.annotation}>{annotation}</div>}
          </div>
        );
      })}
    </div>
  );
}
