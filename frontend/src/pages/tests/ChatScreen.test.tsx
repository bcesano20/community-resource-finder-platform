import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ChatScreen } from '../ChatScreen';

const submitFollowUp = vi.fn<(question: string) => Promise<boolean>>();

vi.mock('@/hooks/useAudioRecorder', () => ({
  useAudioRecorder: () => ({ isRecording: false, startRecording: vi.fn(), stopRecording: vi.fn() }),
}));

vi.mock('@/hooks/useConversation', () => ({
  useConversation: () => ({
    messages: [],
    isSending: false,
    error: null,
    canAskFollowUp: true,
    submitRecording: vi.fn(),
    submitFollowUp,
  }),
}));

const sendQuestion = (question: string) => {
  render(<ChatScreen onSessionExpired={vi.fn()} />);
  const input = screen.getByLabelText('Follow-up question');
  fireEvent.change(input, { target: { value: question } });
  fireEvent.click(screen.getByLabelText('Send'));
  return input;
};

describe('ChatScreen follow-up input', () => {
  beforeEach(() => {
    submitFollowUp.mockReset();
  });

  it('gives the question back when it can be sent again', async () => {
    submitFollowUp.mockResolvedValue(true);

    const input = sendQuestion('Any shelter?');

    expect(input).toHaveValue('');
    await waitFor(() => expect(input).toHaveValue('Any shelter?'));
  });

  it('stays empty when the question was answered or the conversation is over', async () => {
    submitFollowUp.mockResolvedValue(false);

    const input = sendQuestion('Any shelter?');
    await waitFor(() => expect(submitFollowUp).toHaveBeenCalledWith('Any shelter?'));
    await submitFollowUp.mock.results[0].value;

    expect(input).toHaveValue('');
  });
});
