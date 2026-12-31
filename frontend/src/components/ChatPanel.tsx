import { useEffect, useRef } from 'react';
import type { ChatMessage } from '../api/attempts';
import { useChat } from '../api/useChat';
import styles from './ChatPanel.module.css';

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

interface ChatPanelProps {
  attemptId: number;
  savedMessages: ChatMessage[];
}

export function ChatPanel({ attemptId, savedMessages }: ChatPanelProps) {
  const { messages, draft, setDraft, isReplying, hasChatError, send } = useChat(attemptId, savedMessages);
  const composerRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (isReplying) composerRef.current?.scrollIntoView({ block: 'nearest' });
  }, [messages, isReplying]);

  return (
    <section className={styles.panel} aria-labelledby="chat-heading">
      <h2 id="chat-heading" className={styles.heading}>
        Ask the coach
      </h2>

      {messages.length > 0 && (
        <ol className={styles.messages} aria-live="polite" aria-busy={isReplying}>
          {messages.map((message, index) => (
            <li key={index} className={message.role === 'student' ? styles.student : styles.coach}>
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

      <form
        ref={composerRef}
        className={styles.composer}
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        <input
          className={styles.draft}
          aria-label="Message to the coach"
          placeholder="Ask about this attempt"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <button type="submit" className={styles.send} disabled={isReplying || draft.trim() === ''}>
          Send
        </button>
      </form>

      {hasChatError && (
        <p role="alert" className={styles.error}>
          The coach couldn’t finish replying. Send your message again.
        </p>
      )}
    </section>
  );
}
