import { useState } from 'react';
import { sendMessage, type ChatMessage } from './attempts';

export function useChat(attemptId: number, savedMessages: ChatMessage[]) {
  const [messages, setMessages] = useState(savedMessages);
  const [draft, setDraft] = useState('');
  const [isReplying, setIsReplying] = useState(false);
  const [hasChatError, setHasChatError] = useState(false);

  const send = async () => {
    const text = draft.trim();
    if (text === '' || isReplying) return;

    const showReply = (reply: string) =>
      setMessages([...messages, { role: 'student', text }, { role: 'coach', text: reply }]);

    setDraft('');
    setHasChatError(false);
    setIsReplying(true);
    showReply('');

    try {
      let reply = '';
      for await (const piece of sendMessage(attemptId, text)) {
        reply += piece;
        showReply(reply);
      }
    } catch {
      setMessages(messages);
      setDraft(text);
      setHasChatError(true);
    } finally {
      setIsReplying(false);
    }
  };

  return { messages, draft, setDraft, isReplying, hasChatError, send };
}
