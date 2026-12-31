import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  API_ROUTES,
  ERROR_MESSAGES,
  MAX_AUDIO_SIZE_BYTES,
  MAX_FOLLOW_UP_QUESTIONS,
  PLAN_READY_MESSAGE,
} from '@/helpers/constants';
import { useConversation } from '../useConversation';

// Only the network is mocked, so these tests also cover the parsers and the
// snake_case field names agreed with the backend.
const fetchMock = vi.fn<typeof fetch>();

const PLAN = { steps: [], follow_up_questions: [] };
const AUDIO = new Blob(['audio'], { type: 'audio/webm' });

const mockResponse = (body: unknown, status = 200) =>
  fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(body), { status }));

const mockPlan = (transcript: string, token: string) =>
  mockResponse({ transcript, plan: PLAN, conversation_token: token });

const mockReply = (reply: string) => mockResponse({ reply, plan: null });

const mockError = (status: number) => mockResponse({ detail: 'error' }, status);

// The JSON body of the last request sent to /api/messages/
const lastMessageBody = () => {
  const [url, init] = fetchMock.mock.lastCall ?? [];
  expect(String(url)).toContain(API_ROUTES.messages);
  return JSON.parse(String(init?.body));
};

const setup = () => {
  const onSessionExpired = vi.fn();
  const { result } = renderHook(() => useConversation({ onSessionExpired }));

  return {
    result,
    onSessionExpired,
    record: () => act(() => result.current.submitRecording(AUDIO)),
    ask: (question: string) => act(() => result.current.submitFollowUp(question)),
  };
};

describe('useConversation', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
  });

  it('does not send a follow-up before there is a conversation', async () => {
    const { result, ask } = setup();

    expect(result.current.canAskFollowUp).toBe(false);
    await ask('Any shelter?');

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.current.error).toBe(ERROR_MESSAGES.INVALID_CONVERSATION);
  });

  it('sends the token and the history of the conversation, without the welcome message', async () => {
    const { result, record, ask } = setup();
    mockPlan('Needs food', 'token-1');
    await record();
    expect(result.current.canAskFollowUp).toBe(true);

    mockReply('Yes, there is one.');
    await ask('Any shelter?');

    expect(lastMessageBody()).toEqual({
      question: 'Any shelter?',
      history: [
        { role: 'volunteer', text: 'Needs food' },
        { role: 'assistant', text: PLAN_READY_MESSAGE },
      ],
      conversation_token: 'token-1',
    });
    expect(result.current.messages.at(-1)?.text).toBe('Yes, there is one.');
  });

  it('rejects an audio over the size limit without a request', async () => {
    const { result } = setup();
    const tooLarge = new Blob([new Uint8Array(MAX_AUDIO_SIZE_BYTES + 1)]);

    await act(() => result.current.submitRecording(tooLarge));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.current.error).toBe(ERROR_MESSAGES.AUDIO_TOO_LARGE);
    expect(result.current.isSending).toBe(false);
  });

  it('shows the same error when the backend rejects the audio size', async () => {
    const { result, record } = setup();

    mockError(413);
    await record();

    expect(result.current.error).toBe(ERROR_MESSAGES.AUDIO_TOO_LARGE);
    expect(result.current.isSending).toBe(false);
  });

  it('sends an audio of exactly the size limit', async () => {
    const { result } = setup();
    mockPlan('Needs food', 'token-1');

    await act(() =>
      result.current.submitRecording(new Blob([new Uint8Array(MAX_AUDIO_SIZE_BYTES)])),
    );

    expect(fetchMock).toHaveBeenCalledOnce();
    expect(result.current.error).toBeNull();
  });

  it('starts a new conversation with each recording', async () => {
    const { result, record, ask } = setup();
    mockPlan('Needs food', 'token-1');
    await record();
    for (let i = 0; i < MAX_FOLLOW_UP_QUESTIONS; i += 1) {
      mockReply('Reply');
      await ask('Question');
    }
    expect(result.current.canAskFollowUp).toBe(false);

    mockPlan('Needs a doctor', 'token-2');
    await record();
    expect(result.current.canAskFollowUp).toBe(true);
    mockReply('Reply');
    await ask('Is it free?');

    expect(lastMessageBody()).toEqual({
      question: 'Is it free?',
      history: [
        { role: 'volunteer', text: 'Needs a doctor' },
        { role: 'assistant', text: PLAN_READY_MESSAGE },
      ],
      conversation_token: 'token-2',
    });
  });

  it('keeps the current conversation when a new recording fails', async () => {
    const { result, record, ask } = setup();
    mockPlan('Needs food', 'token-1');
    await record();

    mockError(502);
    await record();
    expect(result.current.error).toBe(ERROR_MESSAGES.GENERIC_ERROR);
    mockReply('Reply');
    await ask('Any shelter?');

    expect(lastMessageBody().conversation_token).toBe('token-1');
  });

  it.each([
    { status: 403, error: ERROR_MESSAGES.FOLLOW_UP_LIMIT_REACHED, canAskFollowUp: false },
    { status: 409, error: ERROR_MESSAGES.INVALID_CONVERSATION, canAskFollowUp: false },
    // The conversation is still valid after these, so the volunteer can try again
    { status: 400, error: ERROR_MESSAGES.GENERIC_ERROR, canAskFollowUp: true },
    { status: 502, error: ERROR_MESSAGES.GENERIC_ERROR, canAskFollowUp: true },
  ])('handles a $status on a follow-up', async ({ status, error, canAskFollowUp }) => {
    const { result, onSessionExpired, record, ask } = setup();
    mockPlan('Needs food', 'token-1');
    await record();

    mockError(status);
    await ask('Any shelter?');

    expect(result.current.error).toBe(error);
    expect(result.current.canAskFollowUp).toBe(canAskFollowUp);
    expect(result.current.isSending).toBe(false);
    expect(onSessionExpired).not.toHaveBeenCalled();
  });

  it('does not count a failed follow-up', async () => {
    const { result, record, ask } = setup();
    mockPlan('Needs food', 'token-1');
    await record();
    mockError(502);
    await ask('Question');

    for (let i = 0; i < MAX_FOLLOW_UP_QUESTIONS; i += 1) {
      expect(result.current.canAskFollowUp).toBe(true);
      mockReply('Reply');
      await ask('Question');
    }

    expect(result.current.canAskFollowUp).toBe(false);
  });

  it('leaves a failed question out of the chat and of the history of the retry', async () => {
    const { result, record, ask } = setup();
    mockPlan('Needs food', 'token-1');
    await record();
    const messagesBefore = result.current.messages;

    mockError(502);
    await ask('Any shelter?');
    expect(result.current.messages).toEqual(messagesBefore);
    mockReply('Yes, there is one.');
    await ask('Any shelter?');

    expect(lastMessageBody().history).toEqual([
      { role: 'volunteer', text: 'Needs food' },
      { role: 'assistant', text: PLAN_READY_MESSAGE },
    ]);
    expect(result.current.messages.filter(({ text }) => text === 'Any shelter?')).toHaveLength(1);
  });

  it('reports an expired session on a 401', async () => {
    const { result, onSessionExpired, record, ask } = setup();
    mockPlan('Needs food', 'token-1');
    await record();

    mockError(401);
    await ask('Any shelter?');

    expect(onSessionExpired).toHaveBeenCalledOnce();
    expect(result.current.error).toBeNull();
  });
});
