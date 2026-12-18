import { useState, type FormEvent } from 'react';
import { parseInput } from './testCases';
import styles from './AddTestForm.module.css';

interface AddTestFormProps {
  submitLabel: string;
  onAdd: (input: string, expected: string) => void;
}

export function AddTestForm({ submitLabel, onAdd }: AddTestFormProps) {
  const [input, setInput] = useState('');
  const [expected, setExpected] = useState('');
  const isEmpty = input.trim() === '';

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (isEmpty) return;
    onAdd(parseInput(input), expected.trim());
    setInput('');
    setExpected('');
  };

  return (
    <form className={styles.form} onSubmit={submit}>
      <input
        aria-label="Test input"
        className={`${styles.field} ${styles.input}`}
        placeholder="input"
        value={input}
        onChange={(event) => setInput(event.target.value)}
      />
      <input
        aria-label="Expected output, optional"
        className={`${styles.field} ${styles.expected}`}
        placeholder="expected"
        value={expected}
        onChange={(event) => setExpected(event.target.value)}
      />
      <button type="submit" className={styles.submit} disabled={isEmpty}>
        {submitLabel}
      </button>
    </form>
  );
}
