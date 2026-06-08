/**
 * Real-time streaming ASR hook.
 * Records audio in 3-second chunks and sends each to Whisper.
 * Partial transcriptions accumulate and display live on screen.
 */
import { useState, useRef, useCallback } from "react";
import * as FileSystem from "expo-file-system/legacy";
import {
  AudioModule,
  IOSOutputFormat,
  AudioQuality,
  useAudioRecorder,
  setAudioModeAsync,
} from "expo-audio";
import { cleanTranscription } from "../utils/text-cleanup";

const TRANSCRIBE_URL =
  "https://ack-7--acam-kagimu-whisper-endpoint-transcriber-transcri-1ca5af.modal.run";

const CHUNK_INTERVAL_MS = 3000;

const RECORDING_OPTIONS = {
  extension: ".m4a",
  sampleRate: 16000,
  numberOfChannels: 1,
  bitRate: 128000,
  android: { outputFormat: "mpeg4" as const, audioEncoder: "aac" as const },
  ios: {
    outputFormat: IOSOutputFormat.MPEG4AAC,
    audioQuality: AudioQuality.MAX,
    linearPCMBitDepth: 16,
    linearPCMIsBigEndian: false,
    linearPCMIsFloat: false,
  },
  web: { mimeType: "audio/webm", bitsPerSecond: 128000 },
};

export function useRealtimeASR(language: string = "EN") {
  const [isStreaming, setIsStreaming] = useState(false);
  const [partialText, setPartialText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const recorder = useAudioRecorder(RECORDING_OPTIONS as any);
  const chunkTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const accumulatedRef = useRef("");
  const isStreamingRef = useRef(false);
  const langRef = useRef(language);
  langRef.current = language;

  const transcribeChunk = useCallback(async (uri: string) => {
    try {
      const base64Audio = await FileSystem.readAsStringAsync(uri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      if (!base64Audio || base64Audio.length < 200) return;

      const response = await fetch(TRANSCRIBE_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audio_base64: base64Audio,
          language: langRef.current === "LG" ? "lug" : "en",
          mime_type: "audio/m4a",
        }),
      });

      if (!response.ok) return;
      const data = await response.json();
      const chunk = cleanTranscription((data.transcription ?? "").trim());

      if (chunk) {
        accumulatedRef.current = accumulatedRef.current
          ? `${accumulatedRef.current} ${chunk}`
          : chunk;
        setPartialText(accumulatedRef.current);
      }
    } catch (e) {
      console.warn("Chunk transcription error:", e);
    }
  }, []);

  const cycleChunk = useCallback(async () => {
    if (!isStreamingRef.current) return;
    try {
      await recorder.stop();
      const uri = recorder.uri;
      if (uri) transcribeChunk(uri); // fire and forget — don't await
      // Restart immediately for next chunk
      if (isStreamingRef.current) {
        await recorder.prepareToRecordAsync();
        recorder.record();
      }
    } catch (e) {
      console.warn("Chunk cycle error:", e);
    }
  }, [recorder, transcribeChunk]);

  const startStreaming = useCallback(async () => {
    try {
      const { granted } = await AudioModule.requestRecordingPermissionsAsync();
      if (!granted) { setError("Microphone permission required."); return; }

      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      accumulatedRef.current = "";
      setPartialText("");
      setError(null);
      isStreamingRef.current = true;
      setIsStreaming(true);

      await recorder.prepareToRecordAsync();
      recorder.record();

      chunkTimerRef.current = setInterval(cycleChunk, CHUNK_INTERVAL_MS);
    } catch (e: any) {
      setError(e?.message ?? "Failed to start.");
      setIsStreaming(false);
    }
  }, [recorder, cycleChunk]);

  const stopStreaming = useCallback(async (): Promise<string> => {
    isStreamingRef.current = false;
    if (chunkTimerRef.current) {
      clearInterval(chunkTimerRef.current);
      chunkTimerRef.current = null;
    }
    try {
      await recorder.stop();
      const uri = recorder.uri;
      if (uri) await transcribeChunk(uri); // await final chunk
    } catch {}
    await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
    setIsStreaming(false);
    return accumulatedRef.current;
  }, [recorder, transcribeChunk]);

  const reset = useCallback(() => {
    accumulatedRef.current = "";
    setPartialText("");
    setError(null);
  }, []);

  return { isStreaming, partialText, error, startStreaming, stopStreaming, reset };
}
