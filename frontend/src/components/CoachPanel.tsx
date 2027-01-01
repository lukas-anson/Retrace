import { useEffect, useRef } from 'react';
import type { ChatMessage } from '../api/attempts';
import { useChat } from '../api/useChat';
import styles from './CoachPanel.module.css';

const HINT_NAMES = ['pattern', 'the bug', 'the fix in words'];

function MessageText({ text }: { text: string }) {
  return text.split('`').map((part, index) =>
    index % 2 === 1 ? (
      <code key={index} className={styles.code}>
        {part}
      </code>
    ) : (
      part
    ),
  );
}

interface CoachPanelProps {
  attemptId: number;
  hints: string[];
  savedMessages: ChatMessage[];
  isOpeningHint: boolean;
  hasHintError: boolean;
  onOpenNextHint: () => void;
}

export function CoachPanel({
  attemptId,
  hints,
  savedMessages,
  isOpeningHint,
  hasHintError,
  onOpenNextHint,
}: CoachPanelProps) {
  const { messages, draft, setDraft, isReplying, hasChatError, send } = useChat(attemptId, savedMessages);
  const lastMessageRef = useRef<HTMLLIElement>(null);
  const canChat = hints.length > 0;
  const hasMoreHints = hints.length < HINT_NAMES.length;

  useEffect(() => {
    if (isReplying) lastMessageRef.current?.scrollIntoView({ block: 'nearest' });
  }, [messages, isReplying]);

  return (
    <section className={styles.panel} aria-labelledby="coach-heading">
      <div className={styles.header}>
        <h2 id="coach-heading" className={styles.heading}>
          Coach
        </h2>
        <div className={styles.ladder}>
          <span>hints</span>
          {HINT_NAMES.map((name, index) => (
            <span key={name} aria-hidden="true" className={styles.rung} data-open={index < hints.length} />
          ))}
          <span className="visually-hidden">
            {hints.length} of {HINT_NAMES.length} open
          </span>
          {hints.length > 0 && hasMoreHints && (
            // The first hint's call saved all three, so the rest open at once. A loading state would only flicker.
            <button type="button" className={styles.nextHint} onClick={onOpenNextHint}>
              Next hint
            </button>
          )}
        </div>
      </div>

      <div className={styles.thread}>
        {hints.length === 0 && (
          <div className={styles.start}>
            <h3 className={styles.startHeading}>Stuck? Open a hint.</h3>
            <p className={styles.startText}>There are three, and each one tells you more than the last.</p>
            <ol className={styles.hintList}>
              {HINT_NAMES.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ol>
            <button type="button" className={styles.firstHint} disabled={isOpeningHint} onClick={onOpenNextHint}>
              {isOpeningHint && <span className="spinner" aria-hidden="true" />}
              {isOpeningHint ? 'Reading your code…' : 'Show the first hint'}
            </button>
          </div>
        )}
        {hints.map((hint, index) => (
          <div key={HINT_NAMES[index]} className={styles.hint}>
            <h3 className={styles.hintLabel}>
              hint {index + 1} · {HINT_NAMES[index]}
            </h3>
            <p className={styles.hintText}>
              <MessageText text={hint} />
            </p>
          </div>
        ))}
        {hasHintError && (
          <p role="alert" className={styles.error}>
            Couldn’t get a hint. Try again.
          </p>
        )}

        {messages.length > 0 && (
          <ol className={styles.messages} aria-live="polite" aria-busy={isReplying}>
            {messages.map((message, index) => (
              <li
                key={index}
                ref={index === messages.length - 1 ? lastMessageRef : undefined}
                className={message.role === 'student' ? styles.student : styles.coach}
              >
                <span className="visually-hidden">{message.role === 'student' ? 'You: ' : 'Coach: '}</span>
                {message.text === '' ? (
                  <span className={styles.thinking}>Thinking…</span>
                ) : (
                  <MessageText text={message.text} />
                )}
              </li>
            ))}
          </ol>
        )}
        {hasChatError && (
          <p role="alert" className={styles.error}>
            The coach couldn’t finish replying. Send your message again.
          </p>
        )}
      </div>

      <form
        className={styles.composer}
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        <div className={styles.composerRow}>
          <input
            className={styles.draft}
            aria-label="Message to the coach"
            placeholder="Ask about this attempt…"
            disabled={!canChat}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <button type="submit" className={styles.send} disabled={!canChat || isReplying || draft.trim() === ''}>
            Send
          </button>
        </div>
        <p className={styles.caption}>
          {canChat ? 'The coach won’t go past the hints you’ve opened.' : 'Open the first hint to start chatting.'}
        </p>
      </form>
    </section>
  );
}
