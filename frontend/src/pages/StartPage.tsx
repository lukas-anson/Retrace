import { useState, type SubmitEvent } from 'react';
import { useNavigate } from 'react-router';
import { createAttempt } from '../api/attempts';
import { CodeEditor } from '../components/CodeEditor';
import styles from './StartPage.module.css';

const CODE_PLACEHOLDER = 'class Solution:\n    def lengthOfLongestSubstring(self, s: str) -> int:\n        ...';

export function StartPage() {
  const [code, setCode] = useState('');
  const [testInput, setTestInput] = useState('');
  const [expected, setExpected] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [hasError, setHasError] = useState(false);
  const navigate = useNavigate();

  const isIncomplete = [code, testInput, expected].some((value) => value.trim() === '');

  const save = async (event: SubmitEvent) => {
    event.preventDefault();
    setIsSaving(true);
    setHasError(false);
    try {
      const attempt = await createAttempt({ code, test_input: testInput, expected });
      navigate(`/attempts/${attempt.id}`);
    } catch {
      setHasError(true);
      setIsSaving(false);
    }
  };

  return (
    <main className={styles.page}>
      <div>
        <h1 className={styles.heading}>What did you just fail?</h1>
        <p className={styles.lede}>Paste your solution and a test it failed.</p>
      </div>

      <form className={styles.card} onSubmit={save}>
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
          <button type="submit" className={styles.submit} disabled={isIncomplete || isSaving}>
            {isSaving ? 'Saving…' : 'Get help'}
          </button>
        </div>
        {hasError && (
          <p role="alert" className={styles.error}>
            Couldn’t save your attempt. Is the backend running?
          </p>
        )}
      </form>
    </main>
  );
}
