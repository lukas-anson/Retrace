import type { Token } from './highlightPython';
import styles from './PythonTokens.module.css';

export function PythonTokens({ tokens }: { tokens: Token[] }) {
  return tokens.map((token, index) =>
    token.kind === 'plain' ? (
      token.text
    ) : (
      <span key={index} className={styles[token.kind]}>
        {token.text}
      </span>
    ),
  );
}
