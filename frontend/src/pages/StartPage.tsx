import { useState } from 'react';
import { CodeEditor } from '../components/CodeEditor';
import styles from './StartPage.module.css';

const CODE_PLACEHOLDER = 'class Solution:\n    def lengthOfLongestSubstring(self, s: str) -> int:\n        ...';

export function StartPage() {
  const [code, setCode] = useState('');
  const [testInput, setTestInput] = useState('');
  const [expected, setExpected] = useState('');

  return (
    <main className={styles.page}>
      <div>
        <h1 className={styles.heading}>What did you just fail?</h1>
        <p className={styles.lede}>Paste your solution and a test it failed.</p>
      </div>

      <form className={styles.card}>
        <div className={styles.editorHeader}>
          <span>solution.py</span>
          <span>Python 3</span>
        </div>
        <CodeEditor ariaLabel="Your code" placeholder={CODE_PLACEHOLDER} value={code} onChange={setCode} />
        <div className={styles.failingTest}>
          <span className={styles.failingLabel}>failing test</span>
          <input
            aria-label="Failing test input"
            className={`${styles.field} ${styles.inputField}`}
            placeholder="input"
            value={testInput}
            onChange={(event) => setTestInput(event.target.value)}
          />
          <input
            aria-label="Expected output"
            className={`${styles.field} ${styles.expectedField}`}
            placeholder="expected"
            value={expected}
            onChange={(event) => setExpected(event.target.value)}
          />
        </div>
      </form>
    </main>
  );
}
