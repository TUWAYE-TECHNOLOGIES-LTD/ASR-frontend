import { useCallback, useEffect, useRef, useState } from "react";
import {
  RealtimeLanguage,
  RealtimeTranscriptionSession,
} from "../services/realtime-transcription.service";

type RealtimeStatus =
  | "idle"
  | "connecting"
  | "streaming"
  | "finalizing"
  | "ended"
  | "done"
  | "error";

type StartOptions = {
  language: RealtimeLanguage;
  segmentMs?: number;
};

type AudioRecorderHandle = {
  isRecording: boolean;
  startRecording: () => Promise<void>;
  stopRecording: () => Promise<string | null>;
};

export function useRealtimeTranscription(recorder: AudioRecorderHandle) {
  const sessionRef = useRef<RealtimeTranscriptionSession | null>(null);
  const activeRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finalizeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const partialRef = useRef("");

  const [status, setStatus] = useState<RealtimeStatus>("idle");
  const [partialTranscript, setPartialTranscript] = useState("");
  const [finalTranscript, setFinalTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);
  const FINALIZE_TIMEOUT_MS = 8000;

  const clearTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const clearFinalizeTimer = () => {
    if (finalizeTimerRef.current) {
      clearTimeout(finalizeTimerRef.current);
      finalizeTimerRef.current = null;
    }
  };

  const stopActiveSession = useCallback(async () => {
    activeRef.current = false;
    clearTimer();
    clearFinalizeTimer();
    setError(null);
    setStatus("finalizing");

    let chunkUri: string | null = null;
    if (recorder.isRecording) {
      try {
        chunkUri = await recorder.stopRecording();
      } catch {
        chunkUri = null;
      }
    }

    if (chunkUri && sessionRef.current) {
      await sessionRef.current.sendAudioChunk(chunkUri);
    }

    await sessionRef.current?.finish();
    finalizeTimerRef.current = setTimeout(() => {
      // Graceful fallback: keep latest partial text and unblock UI if final never arrives.
      if (partialRef.current) {
        setFinalTranscript((current) => current || partialRef.current);
      }
      sessionRef.current?.close();
      sessionRef.current = null;
      setError("Realtime finalization timed out. Showing latest transcript.");
      setStatus("done");
    }, FINALIZE_TIMEOUT_MS);
  }, [recorder]);

  const cancelActiveSession = useCallback(
    async (nextStatus: RealtimeStatus = "idle") => {
      activeRef.current = false;
      clearTimer();
      clearFinalizeTimer();

      if (recorder.isRecording) {
        try {
          await recorder.stopRecording();
        } catch {
          // Best-effort cleanup.
        }
      }

      sessionRef.current?.close();
      sessionRef.current = null;
      setStatus(nextStatus);
    },
    [recorder],
  );

  const abortActiveSession = useCallback(async () => {
    await cancelActiveSession("error");
  }, [cancelActiveSession]);

  const scheduleNextChunk = useCallback(
    (segmentMs: number) => {
      clearTimer();
      timerRef.current = setTimeout(async () => {
        if (!activeRef.current) return;

        try {
          const chunkUri = await recorder.stopRecording();
          if (!activeRef.current) return;
          const activeSession = sessionRef.current;
          await recorder.startRecording();

          if (chunkUri && activeSession) {
            await activeSession.sendAudioChunk(chunkUri);
          }

          scheduleNextChunk(segmentMs);
        } catch (err) {
          if (!activeRef.current) {
            return;
          }
          setError(err instanceof Error ? err.message : "Realtime chunk upload failed");
          await abortActiveSession();
        }
      }, segmentMs);
    },
    [abortActiveSession, recorder],
  );

  const startRealtime = useCallback(
    async ({ language, segmentMs = 2400 }: StartOptions): Promise<boolean> => {
      try {
        setError(null);
        setPartialTranscript("");
        setFinalTranscript("");
        partialRef.current = "";
        setStatus("connecting");

        sessionRef.current = new RealtimeTranscriptionSession(language, {
          onPartial: (transcript) => {
            partialRef.current = transcript;
            setPartialTranscript(transcript);
          },
          onFinal: (transcript) => {
            clearFinalizeTimer();
            partialRef.current = transcript;
            setFinalTranscript(transcript);
            setPartialTranscript(transcript);
          },
          onError: (err) => {
            setError(err.message);
            setStatus("error");
            void abortActiveSession();
          },
          onStatus: setStatus,
        });

        await sessionRef.current.connect();
        await recorder.startRecording();
        activeRef.current = true;
        setStatus("streaming");
        scheduleNextChunk(segmentMs);
        return true;
      } catch (err: any) {
        setError(err?.message ?? "Failed to start realtime transcription");
        void abortActiveSession();
        return false;
      }
    },
    [abortActiveSession, recorder, scheduleNextChunk],
  );

  const stopRealtime = useCallback(async () => {
    if (activeRef.current) {
      await stopActiveSession();
      return;
    }
    if (sessionRef.current) {
      await cancelActiveSession("idle");
    }
  }, [cancelActiveSession, stopActiveSession]);

  useEffect(() => {
    return () => {
      clearTimer();
      clearFinalizeTimer();
      sessionRef.current?.close();
      sessionRef.current = null;
    };
  }, []);

  return {
    isRecording: recorder.isRecording,
    status,
    partialTranscript,
    finalTranscript,
    error,
    startRealtime,
    stopRealtime,
  };
}
