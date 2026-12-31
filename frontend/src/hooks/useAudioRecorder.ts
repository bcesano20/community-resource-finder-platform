import { useCallback, useEffect, useRef, useState } from 'react';

import { AUDIO_BITS_PER_SECOND, MAX_RECORDING_SECONDS } from '@/helpers/constants';

interface UseAudioRecorderOptions {
  // Called with the audio when the recording stops by itself at the time
  // limit. A manual stop doesn't call it: stopRecording() returns the audio.
  onMaxDurationReached: (audio: Blob) => void;
}

export function useAudioRecorder({ onMaxDurationReached }: UseAudioRecorderOptions) {
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const stopResolveRef = useRef<((blob: Blob) => void) | null>(null);
  const maxDurationTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // The timer fires long after it was created, so it reads the
  // callback from here to get the latest one, not the one from that old render.
  const onMaxDurationReachedRef = useRef(onMaxDurationReached);
  useEffect(() => {
    onMaxDurationReachedRef.current = onMaxDurationReached;
  }, [onMaxDurationReached]);

  // Leaving the screen mid-recording discards the audio: no late callback, and the mic is released by `onstop`.
  useEffect(
    () => () => {
      clearTimeout(maxDurationTimerRef.current);
      if (mediaRecorderRef.current?.state === 'recording') mediaRecorderRef.current.stop();
    },
    [],
  );

  // Returns a promise instead of relying on the `audioBlob` state, since the
  // blob is only assembled asynchronously inside `onstop` — callers that need
  // the recording right after stopping (e.g. to submit it) can await this.
  const stopRecording = useCallback((): Promise<Blob> => {
    clearTimeout(maxDurationTimerRef.current);
    setIsRecording(false);

    return new Promise((resolve) => {
      stopResolveRef.current = resolve;
      mediaRecorderRef.current?.stop();
    });
  }, []);

  const startRecording = useCallback(async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mediaRecorder = new MediaRecorder(stream, {
      audioBitsPerSecond: AUDIO_BITS_PER_SECOND,
    });
    chunksRef.current = [];

    mediaRecorder.ondataavailable = (event) => {
      chunksRef.current.push(event.data);
    };
    mediaRecorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
      setAudioBlob(blob);

      // release the mic so the browser's recording indicator turns off
      stream.getTracks().forEach((track) => track.stop());

      stopResolveRef.current?.(blob);
      stopResolveRef.current = null;
    };

    mediaRecorder.start();
    mediaRecorderRef.current = mediaRecorder;
    setIsRecording(true);

    clearTimeout(maxDurationTimerRef.current);
    maxDurationTimerRef.current = setTimeout(() => {
      void stopRecording().then((audio) => onMaxDurationReachedRef.current(audio));
    }, MAX_RECORDING_SECONDS * 1000);
  }, [stopRecording]);

  return { isRecording, audioBlob, startRecording, stopRecording };
}
