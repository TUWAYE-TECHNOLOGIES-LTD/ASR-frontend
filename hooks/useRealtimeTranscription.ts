import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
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
    discard?: boolean;
  }) => Promise<string | null>;
};

const DEFAULT_SEGMENT_MS = 3000;
// Includes the first chunk's possible cold start. Never label partial text final
// merely because a timer elapsed; the server must acknowledge completion.
const FINALIZE_TIMEOUT_MS = 180000;

export function useRealtimeTranscription(recorder: AudioRecorderHandle) {
  const recorderRef = useRef(recorder);
  recorderRef.current = recorder;
  const sessionRef = useRef<RealtimeTranscriptionSession | null>(null);
  const activeRef = useRef(false);
  const chunkBusyRef = useRef(false);
  const rotationPromiseRef = useRef<Promise<void> | null>(null);
  const finalReceivedRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finalizeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const partialRef = useRef("");
  const segmentMsRef = useRef(DEFAULT_SEGMENT_MS);
  const revision = useRef(0);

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
    clearTimer();
    partialRef.current = transcript;
    setFinalTranscript(transcript);
    setPartialTranscript(transcript);
    setError(null);
    setStatus("done");
    activeRef.current = false;
    void recorderRef.current.stopRecording({ discard:true }).catch(() => undefined);
    sessionRef.current?.close();
    sessionRef.current = null;
  }, []);

  const cancelActiveSession = useCallback(
    async (nextStatus: RealtimeStatus = "idle") => {
      const ticket=++revision.current;
      const cancelledSession=sessionRef.current;
      sessionRef.current=null;
      cancelledSession?.close();
      activeRef.current = false;
      finalReceivedRef.current = false;
      chunkBusyRef.current = false;
      clearTimer();
      clearFinalizeTimer();

      try { await recorder.stopRecording({ preserveRecordingSession: false, discard:true }); } catch { /* Native hook retains its error state. */ }
      if (ticket===revision.current) setStatus(nextStatus);
    },
    [recorder],
  );

  const abortActiveSession = useCallback(async () => {
    await cancelActiveSession("error");
  }, [cancelActiveSession]);

  const scheduleNextChunk = useCallback(() => {
    clearTimer();
    timerRef.current = setTimeout(() => {
      const work=rotateChunkRef.current();
      rotationPromiseRef.current=work;
      void work.finally(() => { if (rotationPromiseRef.current===work) rotationPromiseRef.current=null; }).catch(() => undefined);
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
    await rotationPromiseRef.current;

    let chunkUri: string | null = null;
      try {
        chunkUri = await recorder.stopRecording({
          preserveRecordingSession: false,
        });
      } catch {
        chunkUri = null;
      }

    if (chunkUri && sessionRef.current) {
      try {
        await sessionRef.current.sendAudioChunk(chunkUri);
      } catch (chunkErr) {
        setError(chunkErr instanceof Error ? chunkErr.message : "Final chunk upload failed");
        await abortActiveSession();
        return;
      }
    }

    try {
      const session=sessionRef.current;
      if (!session) throw new Error('Realtime session disconnected');
      await session.finish();
    }
    catch { setError('Realtime finalization failed. Please record again.'); await abortActiveSession(); return; }

    if (!finalReceivedRef.current) {
      finalizeTimerRef.current = setTimeout(() => {
        if (finalReceivedRef.current) return;
        sessionRef.current?.close();
        sessionRef.current = null;
        setError("Realtime finalization timed out. Please try again.");
        setStatus("error");
      }, FINALIZE_TIMEOUT_MS);
    }
  }, [abortActiveSession, recorder]);

  const startRealtime = useCallback(
    async ({
      language,
      segmentMs = DEFAULT_SEGMENT_MS,
    }: StartOptions): Promise<boolean> => {
      const ticket = ++revision.current;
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
            if (ticket !== revision.current) return;
            partialRef.current = transcript;
            setPartialTranscript(transcript);
            if (transcript) setError(null);
          },
          onFinal: (transcript) => {
            if (ticket !== revision.current) return;
            completeSession(transcript);
          },
          onError: (err) => {
            if (ticket !== revision.current) return;
            if (finalReceivedRef.current) return;
            setError(err.message);
            setStatus("error");
            void abortActiveSession();
          },
          onStatus: (next) => {
            if (ticket !== revision.current) return;
            if (next === "finalizing") setStatus("finalizing");
            else if (next === "streaming") setStatus("streaming");
            else if (next === "error" && !finalReceivedRef.current) {
              setStatus("error");
            }
          },
        });

        await sessionRef.current.connect();
        if (ticket !== revision.current) return false;
        await recorder.startRecording();
        if (ticket !== revision.current) { await recorder.stopRecording({ discard:true }); return false; }
        activeRef.current = true;
        setStatus("streaming");
        scheduleNextChunk();
        return true;
      } catch (err: unknown) {
        if (ticket !== revision.current) return false;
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

  const cancelRef = useRef(cancelActiveSession);
  cancelRef.current = cancelActiveSession;
  useFocusEffect(useCallback(() => () => { void cancelRef.current().catch(() => undefined); },[]));
  useEffect(() => {
    const listener=AppState.addEventListener('change',state => {
      if (state !== 'active') void cancelRef.current().catch(() => undefined);
    });
    return () => {
      revision.current++; activeRef.current=false; listener.remove();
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
