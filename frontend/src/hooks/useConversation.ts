import { useCallback, useState } from 'react';

import { sendMessagAPICall } from '@/api/messages';
import { submitQueryAPICall } from '@/api/queries';
import { useFollowUpLimit } from '@/hooks/useFollowUpLimit';
import {
  ERROR_MESSAGES,
  MAX_AUDIO_SIZE_BYTES,
  PLAN_READY_MESSAGE,
  WELCOME_CHAT_MESSAGE,
} from '@/helpers/constants';
import type { ApiErrorInterface, ChatMessageInterface } from '@/types';

interface UseConversationOptions {
  // Called on a 401 from the backend (expired or invalid session token), so
  // the app can drop back to the unlock screen.
  onSessionExpired: () => void;
}

export function useConversation({ onSessionExpired }: UseConversationOptions) {
  const [messages, setMessages] = useState<ChatMessageInterface[]>([WELCOME_CHAT_MESSAGE]);
  const [isSending, setIsSending] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  // Issued by /api/queries/ for each new recording; null until a plan exists.
  const [conversationToken, setConversationToken] = useState<string | null>(null);
  // Index in `messages` where the current conversation starts, so follow-ups
  // only send this conversation's history, not earlier recordings.
  const [conversationStart, setConversationStart] = useState<number>(0);

  const { hasReachedLimit, registerFollowUp, resetFollowUps, reachLimit } = useFollowUpLimit();

  const handleError = useCallback(
    (err: unknown) => {
      const apiError = err as Partial<ApiErrorInterface>;
      if (apiError?.status === 401) {
        onSessionExpired();
        return;
      }
      setError(ERROR_MESSAGES.GENERIC_ERROR);
    },
    [onSessionExpired],
  );

  // First turn: the recorded audio, transcribed and planned by /api/queries/.
  const submitRecording = useCallback(
    async (audio: Blob) => {
      // The backend would reject it anyway, so don't spend the upload.
      if (audio.size > MAX_AUDIO_SIZE_BYTES) {
        setError(ERROR_MESSAGES.AUDIO_TOO_LARGE);
        return;
      }

      setIsSending(true);
      setError(null);
      const start = messages.length;

      try {
        const { transcript, plan, conversationToken: token } = await submitQueryAPICall(audio);

        setMessages((current) => [
          ...current,
          { id: crypto.randomUUID(), role: 'volunteer', text: transcript },
          { id: crypto.randomUUID(), role: 'assistant', text: PLAN_READY_MESSAGE, plan },
        ]);
        setConversationToken(token);
        setConversationStart(start);
        resetFollowUps();
      } catch (err) {
        if ((err as Partial<ApiErrorInterface>)?.status === 413) {
          // Only happens if the backend limit is lower than MAX_AUDIO_SIZE_BYTES.
          setError(ERROR_MESSAGES.AUDIO_TOO_LARGE);
          return;
        }
        handleError(err);
      } finally {
        setIsSending(false);
      }
    },
    [messages.length, handleError, resetFollowUps],
  );

  // Later turns: typed follow-up questions sent to /api/messages/, with the
  // current conversation's history and its token. The backend enforces the
  // follow-up limit; useFollowUpLimit only mirrors it in the UI.
  // Resolves to true when the question failed but can be sent again.
  const submitFollowUp = useCallback(
    async (question: string): Promise<boolean> => {
      if (!conversationToken) {
        setError(ERROR_MESSAGES.INVALID_CONVERSATION);
        return false;
      }

      setIsSending(true);
      setError(null);

      // The welcome bubble is frontend-only and was never part of the real exchange.
      const history = messages
        .slice(conversationStart)
        .filter((message) => message.id !== WELCOME_CHAT_MESSAGE.id);
      const volunteerMessage: ChatMessageInterface = {
        id: crypto.randomUUID(),
        role: 'volunteer',
        text: question,
      };
      setMessages((current) => [...current, volunteerMessage]);

      try {
        const { reply, plan } = await sendMessagAPICall(question, history, conversationToken);
        registerFollowUp();
        setMessages((current) => [
          ...current,
          { id: crypto.randomUUID(), role: 'assistant', text: reply, plan },
        ]);
        return false;
      } catch (err) {
        // The question was never answered, so it can't stay in the history: a
        // retry would send it twice.
        setMessages((current) => current.filter((message) => message.id !== volunteerMessage.id));

        const status = (err as Partial<ApiErrorInterface>)?.status;

        if (status === 403) {
          // Follow-up limit reached on the server for this conversation.
          reachLimit();
          setError(ERROR_MESSAGES.FOLLOW_UP_LIMIT_REACHED);
          return false;
        }
        if (status === 409) {
          // Token tampered with, expired or from another session.
          setConversationToken(null);
          setError(ERROR_MESSAGES.INVALID_CONVERSATION);
          return false;
        }
        handleError(err);
        return true;
      } finally {
        setIsSending(false);
      }
    },
    [messages, conversationStart, conversationToken, handleError, registerFollowUp, reachLimit],
  );

  return {
    messages,
    isSending,
    error,
    canAskFollowUp: conversationToken !== null && !hasReachedLimit,
    submitRecording,
    submitFollowUp,
  };
}
