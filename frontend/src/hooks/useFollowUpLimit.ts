import { useCallback, useState } from 'react';

import { MAX_FOLLOW_UP_QUESTIONS } from '@/helpers/constants';

export function useFollowUpLimit() {
  const [count, setCount] = useState<number>(0);

  const registerFollowUp = useCallback(() => {
    setCount((current) => Math.min(current + 1, MAX_FOLLOW_UP_QUESTIONS));
  }, []);

  // A new recording starts a new conversation on the backend.
  const resetFollowUps = useCallback(() => setCount(0), []);

  // The backend is the source of truth: if it says the limit is reached, align with it.
  const reachLimit = useCallback(() => setCount(MAX_FOLLOW_UP_QUESTIONS), []);

  const hasReachedLimit = count >= MAX_FOLLOW_UP_QUESTIONS;
  const remaining = MAX_FOLLOW_UP_QUESTIONS - count;

  return { count, remaining, hasReachedLimit, registerFollowUp, resetFollowUps, reachLimit };
}
