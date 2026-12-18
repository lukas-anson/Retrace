import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useApi } from '../../api/client';
import type { CoachState, ThreadItem } from '../../api/types';
import styles from './CoachPanel.module.css';

const HINT_COUNT = 3;

function ThreadEntry({ item }: { item: ThreadItem }) {
  switch (item.kind) {
    case 'coach':
      return (
        <div className={styles.coachMessage}>
          <div className={styles.speaker}>coach</div>
          <p className={styles.text}>{item.text}</p>
        </div>
      );
    case 'me':
      return <div className={styles.myMessage}>{item.text}</div>;
    case 'hint':
      return (
        <div className={styles.hint}>
          <div className={styles.hintLabel}>{item.hint.label}</div>
          <p className={styles.text}>{item.hint.text}</p>
          {item.hint.citations.length > 0 && (
            <div className={styles.citations}>
              <span className={styles.citationsLabel}>same mistake before:</span>
              {item.hint.citations.map((citation) => (
                <Link key={citation.problemTitle} to="/progress" className={styles.citation}>
                  {citation.problemTitle} · {citation.date}
                </Link>
              ))}
            </div>
          )}
        </div>
      );
  }
}

export function CoachPanel({ attemptId }: { attemptId: string }) {
  const api = useApi();
  const [coach, setCoach] = useState<CoachState | null>(null);
  const [draft, setDraft] = useState('');

  useEffect(() => {
    api.getCoach(attemptId).then(setCoach);
  }, [api, attemptId]);

  if (!coach) return <section className={styles.panel} aria-busy="true" />;

  const isLadderDone = coach.hintsShown >= HINT_COUNT;

  const send = (event: FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (text === '') return;
    setDraft('');
    api.sendMessage(attemptId, text).then(setCoach);
  };

  return (
    <section aria-labelledby="coach-heading" className={styles.panel}>
      <div className={styles.header}>
        <h2 id="coach-heading" className={styles.title}>
          Coach
        </h2>
        <div className={styles.ladder}>
          <span>hints</span>
          {Array.from({ length: HINT_COUNT }, (_, index) => (
            <span
              key={index}
              aria-hidden="true"
              className={index < coach.hintsShown ? `${styles.rung} ${styles.rungShown}` : styles.rung}
            />
          ))}
          <span className="visually-hidden">
            {coach.hintsShown} of {HINT_COUNT} shown
          </span>
          <button
            type="button"
            className={styles.nextHint}
            disabled={isLadderDone}
            onClick={() => api.revealNextHint(attemptId).then(setCoach)}
          >
            {isLadderDone ? 'No more hints' : 'Next hint'}
          </button>
        </div>
      </div>

      <div className={styles.thread} aria-live="polite">
        {coach.thread.map((item, index) => (
          <ThreadEntry key={index} item={item} />
        ))}
      </div>

      <form className={styles.composer} onSubmit={send}>
        <div className={styles.composerRow}>
          <input
            aria-label="Ask the coach"
            className={styles.draft}
            placeholder="Ask about this attempt…"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <button type="submit" className={styles.send}>
            Send
          </button>
        </div>
        <div className={styles.caption}>The coach won’t go past the hints you’ve opened.</div>
      </form>
    </section>
  );
}
