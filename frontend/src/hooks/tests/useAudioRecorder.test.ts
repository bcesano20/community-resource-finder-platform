import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AUDIO_BITS_PER_SECOND, MAX_RECORDING_SECONDS } from '@/helpers/constants';
import { useAudioRecorder } from '../useAudioRecorder';

class MockMediaRecorder {
  static instances: MockMediaRecorder[] = [];

  ondataavailable: ((event: BlobEvent) => void) | null = null;
  onstop: (() => void) | null = null;

  state: RecordingState = 'inactive';

  start = vi.fn(() => {
    this.state = 'recording';
  });
  stop = vi.fn(() => {
    this.state = 'inactive';
    this.onstop?.();
  });

  options: MediaRecorderOptions | undefined;

  public constructor(_stream: MediaStream, options?: MediaRecorderOptions) {
    this.options = options;
    MockMediaRecorder.instances.push(this);
  }
}

const MAX_RECORDING_MS = MAX_RECORDING_SECONDS * 1000;

const setup = () => {
  const onMaxDurationReached = vi.fn<(audio: Blob) => void>();
  const hook = renderHook((props) => useAudioRecorder(props), {
    initialProps: { onMaxDurationReached },
  });
  return { ...hook, onMaxDurationReached };
};

const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

describe('useAudioRecorder', () => {
  let stopTrackSpy: ReturnType<typeof vi.fn>;
  let getUserMediaMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.useFakeTimers();
    stopTrackSpy = vi.fn();
    const fakeStream = { getTracks: () => [{ stop: stopTrackSpy }] } as unknown as MediaStream;
    getUserMediaMock = vi.fn().mockResolvedValue(fakeStream);

    Object.defineProperty(navigator, 'mediaDevices', {
      value: { getUserMedia: getUserMediaMock },
      configurable: true,
    });
    vi.stubGlobal('MediaRecorder', MockMediaRecorder);
  });

  afterEach(() => {
    MockMediaRecorder.instances = [];
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('starts with no recording and no audio yet', () => {
    const { result } = setup();

    expect(result.current.isRecording).toBe(false);
    expect(result.current.audioBlob).toBeNull();
  });

  it('requests the mic and flips isRecording on startRecording', async () => {
    const { result } = setup();

    await act(async () => {
      await result.current.startRecording();
    });

    expect(getUserMediaMock).toHaveBeenCalledWith({ audio: true });
    expect(result.current.isRecording).toBe(true);
  });

  it('assembles the recorded chunks into a blob and releases the mic on stop', async () => {
    const { result } = setup();

    await act(async () => {
      await result.current.startRecording();
    });

    const recorderInstance = MockMediaRecorder.instances.at(-1);
    act(() => {
      recorderInstance?.ondataavailable?.({ data: new Blob(['chunk']) } as BlobEvent);
    });

    act(() => {
      result.current.stopRecording();
    });

    expect(result.current.isRecording).toBe(false);
    expect(result.current.audioBlob).toBeInstanceOf(Blob);
    expect(result.current.audioBlob?.type).toBe('audio/webm');
    expect(stopTrackSpy).toHaveBeenCalledTimes(1);
  });

  it('records at the fixed voice bitrate', async () => {
    const { result } = setup();

    await act(() => result.current.startRecording());

    expect(MockMediaRecorder.instances.at(-1)?.options).toEqual({
      audioBitsPerSecond: AUDIO_BITS_PER_SECOND,
    });
  });

  it('stops by itself at the time limit and hands over the audio', async () => {
    const { result, onMaxDurationReached } = setup();
    await act(() => result.current.startRecording());

    await advance(MAX_RECORDING_MS - 1);
    expect(result.current.isRecording).toBe(true);
    expect(onMaxDurationReached).not.toHaveBeenCalled();

    await advance(1);
    expect(result.current.isRecording).toBe(false);
    expect(stopTrackSpy).toHaveBeenCalledOnce();
    expect(onMaxDurationReached).toHaveBeenCalledExactlyOnceWith(result.current.audioBlob);
  });

  it('calls the latest callback, not the one from when the recording started', async () => {
    const { result, rerender, onMaxDurationReached } = setup();
    await act(() => result.current.startRecording());
    const latestCallback = vi.fn<(audio: Blob) => void>();
    rerender({ onMaxDurationReached: latestCallback });

    await advance(MAX_RECORDING_MS);

    expect(latestCallback).toHaveBeenCalledOnce();
    expect(onMaxDurationReached).not.toHaveBeenCalled();
  });

  it('cancels the timer on a manual stop, so it cannot cut the next recording', async () => {
    const { result, onMaxDurationReached } = setup();
    await act(() => result.current.startRecording());
    await advance(MAX_RECORDING_MS / 2);
    await act(async () => {
      await result.current.stopRecording();
    });

    await act(() => result.current.startRecording());
    await advance(MAX_RECORDING_MS - 1);

    expect(result.current.isRecording).toBe(true);
    expect(onMaxDurationReached).not.toHaveBeenCalled();
  });

  it('releases the mic and cancels the timer on unmount', async () => {
    const { result, unmount, onMaxDurationReached } = setup();
    await act(() => result.current.startRecording());

    unmount();
    await advance(MAX_RECORDING_MS);

    expect(stopTrackSpy).toHaveBeenCalledOnce();
    expect(onMaxDurationReached).not.toHaveBeenCalled();
  });
});
