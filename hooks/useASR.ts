import { useState } from 'react';

export function useASR() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const processAudio = async (audioUri: string) => {
    setIsProcessing(true);
    // TODO: Send audio to backend and get transcription
    setIsProcessing(false);
  };

  return { isProcessing, result, processAudio };
}
