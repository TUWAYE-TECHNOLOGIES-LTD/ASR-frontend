import { useState } from "react";
import { asrService } from "../services/asr.service";

export function useASR() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const processAudio = async (audioUri: string) => {
    setIsProcessing(true);
    setError(null);
    try {
      const response = await asrService.uploadAudio(audioUri);
      setResult(response.transcription);
    } catch (err: any) {
      setError(err.message ?? "Transcription failed");
    } finally {
      setIsProcessing(false);
    }
  };

  return { isProcessing, result, error, processAudio };
}
