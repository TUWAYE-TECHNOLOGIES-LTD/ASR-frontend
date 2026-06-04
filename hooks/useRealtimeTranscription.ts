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
  /** Milliseconds between chunk uploads (default 3s) */
  segmentMs?: number;
};

type AudioRecorderHandle = {
  isRecording: boolean;
  startRecording: () => Promise<void>;
  stopRecording: (options?: {
    preserveRecordingSession?: boolean;
  }) => Promise<string | null>;
};

const DEFAULT_SEGMENT_MS = 3000;
const FINALIZE_TIMEOUT_MS = 12000;

export function useRealtimeTranscription(recorder: AudioRecorderHandle) {
  const sessionRef = useRef<RealtimeTranscriptionSession | null>(null);
  const activeRef = useRef(false);
  const chunkBusyRef = useRef(false);
  const finalReceivedRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finalizeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const partialRef = useRef("");
  const segmentMsRef = useRef(DEFAULT_SEGMENT_MS);

  const [status, setStatus] = useState<RealtimeStatus>("idle");
  const [partialTranscript, setPartialTranscript] = useState("");
  const [finalTranscript, setFinalTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);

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

  const completeSession = useCallback((transcript: string) => {
    finalReceivedRef.current = true;
    clearFinalizeTimer();
    partialRef.current = transcript;
    setFinalTranscript(transcript);
    setPartialTranscript(transcript);
    setError(null);
    setStatus("done");
    activeRef.current = false;
    sessionRef.current?.close();
    sessionRef.current = null;
  }, []);

  const cancelActiveSession = useCallback(
    async (nextStatus: RealtimeStatus = "idle") => {
      activeRef.current = false;
      finalReceivedRef.current = false;
      chunkBusyRef.current = false;
      clearTimer();
      clearFinalizeTimer();

      if (recorder.isRecording) {
        try {
          await recorder.stopRecording({ preserveRecordingSession: false });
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

  const scheduleNextChunk = useCallback(() => {
    clearTimer();
    timerRef.current = setTimeout(() => {
      void rotateChunkRef.current();
    }, segmentMsRef.current);
  }, []);

  const rotateChunkRef = useRef<() => Promise<void>>(async () => {});

  rotateChunkRef.current = async () => {
    if (!activeRef.current || chunkBusyRef.current) return;

    chunkBusyRef.current = true;
    try {
      const chunkUri = await recorder.stopRecording({
        preserveRecordingSession: true,
      });
      if (!activeRef.current) return;

      const session = sessionRef.current;
      if (chunkUri && session) {
        await session.sendAudioChunk(chunkUri);
      }

      if (!activeRef.current) return;
      await recorder.startRecording();
      scheduleNextChunk();
    } catch (err) {
      if (!activeRef.current) return;
      setError(
        err instanceof Error ? err.message : "Realtime chunk upload failed",
      );
      await abortActiveSession();
    } finally {
      chunkBusyRef.current = false;
    }
  };

  const stopActiveSession = useCallback(async () => {
    activeRef.current = false;
    clearTimer();
    setStatus("finalizing");

    let chunkUri: string | null = null;
    if (recorder.isRecording) {
      try {
        chunkUri = await recorder.stopRecording({
          preserveRecordingSession: false,
        });
      } catch {
        chunkUri = null;
      }
    }

    if (chunkUri && sessionRef.current) {
      try {
        await sessionRef.current.sendAudioChunk(chunkUri);
      } catch (chunkErr) {
        console.warn("Final chunk upload failed:", chunkErr);
      }
    }

    await sessionRef.current?.finish();

    if (!finalReceivedRef.current) {
      finalizeTimerRef.current = setTimeout(() => {
        if (finalReceivedRef.current) return;
        if (partialRef.current) {
          completeSession(partialRef.current);
          return;
        }
        sessionRef.current?.close();
        sessionRef.current = null;
        setError("Realtime finalization timed out. Please try again.");
        setStatus("error");
      }, FINALIZE_TIMEOUT_MS);
    }
  }, [completeSession, recorder]);

  const startRealtime = useCallback(
    async ({
      language,
      segmentMs = DEFAULT_SEGMENT_MS,
    }: StartOptions): Promise<boolean> => {
      try {
        setError(null);
        setPartialTranscript("");
        setFinalTranscript("");
        partialRef.current = "";
        finalReceivedRef.current = false;
        chunkBusyRef.current = false;
        segmentMsRef.current = segmentMs;
        setStatus("connecting");

        sessionRef.current = new RealtimeTranscriptionSession(language, {
          onPartial: (transcript) => {
            partialRef.current = transcript;
            setPartialTranscript(transcript);
            if (transcript) setError(null);
          },
          onFinal: (transcript) => {
            completeSession(transcript);
          },
          onError: (err) => {
            if (finalReceivedRef.current) return;
            setError(err.message);
            setStatus("error");
            void abortActiveSession();
          },
          onStatus: (next) => {
            if (next === "finalizing") setStatus("finalizing");
            else if (next === "streaming") setStatus("streaming");
            else if (next === "error" && !finalReceivedRef.current) {
              setStatus("error");
            }
          },
        });

        await sessionRef.current.connect();
        await recorder.startRecording();
        activeRef.current = true;
        setStatus("streaming");
        scheduleNextChunk();
        return true;
      } catch (err: unknown) {
        setError(
          err instanceof Error
            ? err.message
            : "Failed to start realtime transcription",
        );
        void abortActiveSession();
        return false;
      }
    },
    [abortActiveSession, completeSession, recorder, scheduleNextChunk],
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
};
