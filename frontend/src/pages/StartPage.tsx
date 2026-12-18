import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router';
import { useApi } from '../api/client';
import { parseInput } from '../features/tests/testCases';
import styles from './StartPage.module.css';

const CODE_PLACEHOLDER = 'class Solution:\n    def lengthOfLongestSubstring(self, s: str) -> int:\n        ...';

export function StartPage() {
  const api = useApi();
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [failingInput, setFailingInput] = useState('');
  const [failingExpected, setFailingExpected] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isCodeEmpty = code.trim() === '';

  const submit = async (event?: FormEvent) => {
    event?.preventDefault();
    if (isCodeEmpty || isSubmitting) return;
    setIsSubmitting(true);
    const { id } = await api.createAttempt({
      code,
      failingInput: failingInput.trim() === '' ? '' : parseInput(failingInput),
      failingExpected: failingExpected.trim(),
    });
    navigate(`/attempts/${id}`);
  };

  // ⌘↵ / Ctrl+↵ submits from the code box; plain Enter must still insert newlines.
  const onCodeKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) submit();
  };

  return (
    <main className={styles.page}>
      <div>
        <h1 className={styles.heading}>What did you just fail?</h1>
        <p className={styles.lede}>
          Paste your solution. The coach works out the problem, finds the mistake and holds back the answer.
        </p>
      </div>

      <form onSubmit={submit} className={styles.form}>
        <div className={styles.editor}>
          <div className={styles.editorHeader}>
            <span>solution.py</span>
            <span>Python 3</span>
          </div>
          <label htmlFor="code" className="visually-hidden">
            Your code
          </label>
          <textarea
            id="code"
            rows={10}
            spellCheck={false}
            className={styles.code}
            placeholder={CODE_PLACEHOLDER}
            value={code}
            onChange={(event) => setCode(event.target.value)}
            onKeyDown={onCodeKeyDown}
          />
          <div className={styles.failingTest}>
            <span className={styles.failingLabel}>
              failing test <span className={styles.optional}>(optional)</span>
            </span>
            <input
              aria-label="Failing test input"
              className={`${styles.field} ${styles.inputField}`}
              placeholder="input"
              value={failingInput}
              onChange={(event) => setFailingInput(event.target.value)}
            />
            <input
              aria-label="Expected output"
              className={`${styles.field} ${styles.expectedField}`}
              placeholder="expected"
              value={failingExpected}
              onChange={(event) => setFailingExpected(event.target.value)}
            />
          </div>
        </div>

        <div className={styles.footer}>
          <span className={styles.note}>Pasted code is treated as data. Instructions inside it are ignored.</span>
          <button type="submit" className={styles.submit} disabled={isCodeEmpty || isSubmitting}>
            Get help
          </button>
        </div>
      </form>
    </main>
  );
}
