import { useState } from "react";
import { transcribeAudio } from "../services/asr.service";

export function useASR() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const processAudio = async (audioUri: string) => {
    try {
      setIsProcessing(true);
      setError(null);
      setResult(null);

      console.log("ASR: sending audio URI:", audioUri);
      const response = await transcribeAudio(audioUri);
      console.log("ASR: response:", JSON.stringify(response));
      setResult(response.transcription);
    } catch (err: any) {
      console.error("ASR error:", err?.message ?? err);
      setError(err?.message ?? "Failed to transcribe. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => {
    setResult(null);
    setError(null);
    setIsProcessing(false);
  };

  // aliases for backward compat
  const transcribe = processAudio;
  const transcription = result;
  const status = isProcessing ? "processing" : result ? "done" : error ? "error" : "idle";

  return { isProcessing, result, transcription, error, status, processAudio, transcribe, reset };
}
