import { useState } from 'react';

export function useAudioRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [audioUri, setAudioUri] = useState<string | null>(null);

  const startRecording = async () => {
    // TODO: Implement audio recording start
    setIsRecording(true);
  };

  const stopRecording = async () => {
    // TODO: Implement audio recording stop
    setIsRecording(false);
  };

  return { isRecording, audioUri, startRecording, stopRecording };
}
