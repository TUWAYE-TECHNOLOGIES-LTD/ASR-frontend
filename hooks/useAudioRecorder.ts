import { useCallback, useEffect, useRef, useState } from "react";
import { useFocusEffect } from 'expo-router';
import {
  AudioModule,
  IOSOutputFormat,
  AudioQuality,
  useAudioRecorder as useExpoAudioRecorder,
  setAudioModeAsync,
} from "expo-audio";
import { AppState } from 'react-native';
import { RecordingLifecycle } from '../services/recording-lifecycle';
import { registerActiveRecorder, stopActiveRecorder } from '../services/audio-session';
import { SPEECH_POLICY } from '../services/speech-policy';
import { captureAccount } from '../services/account-storage';
import { stopSpeech } from '../utils/tts';

const RECORDING_OPTIONS = {
  extension: ".m4a",
  sampleRate: 16000,
  numberOfChannels: 1,
  bitRate: 48000, // Optimized for Whisper speech recognition: 62% smaller upload size & faster transfer
  android: {
    outputFormat: "mpeg4" as const,
    audioEncoder: "aac" as const,
  },
  ios: {
    outputFormat: IOSOutputFormat.MPEG4AAC,
    audioQuality: AudioQuality.MEDIUM,
    linearPCMBitDepth: 16,
    linearPCMIsBigEndian: false,
    linearPCMIsFloat: false,
  },
  web: {
    mimeType: "audio/webm",
    bitsPerSecond: 48000,
  },
};

export function useAudioRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [audioUri, setAudioUri] = useState<string | null>(null);
  const [recordingNotice, setRecordingNotice] = useState<string | null>(null);
  const recorder = useExpoAudioRecorder(RECORDING_OPTIONS as any);
  const session = useRef<RecordingLifecycle | null>(null);
  const preserveMode = useRef(false);
  const unregister = useRef<(() => void) | null>(null);
  const account = useRef<ReturnType<typeof captureAccount> | null>(null);
  const screenActive=useRef(false);

  useEffect(() => {
    let alive = true;
    const lifecycle = new RecordingLifecycle({
      prepare: async () => {
        const current = account.current;
        current?.assertCurrent();
        if (AppState.currentState !== 'active') throw new Error('Return to the app to record.');
        const permission = await AudioModule.getRecordingPermissionsAsync();
        if (!alive) throw new Error('Recording cancelled');
        current?.assertCurrent();
        if (!permission.granted) throw new Error('Microphone permission is required to record.');
        await setAudioModeAsync({ allowsRecording:true, playsInSilentMode:true });
        await recorder.prepareToRecordAsync();
        if (!alive) { await setAudioModeAsync({ allowsRecording:false, playsInSilentMode:true }); throw new Error('Recording cancelled'); }
        current?.assertCurrent();
      },
      record: seconds => recorder.record({ forDuration:seconds }),
      isRecording:() => recorder.isRecording,
      stop: async () => {
        try {
          if (recorder.isRecording) await recorder.stop();
          let uri = recorder.uri;
          for (let i=0; !uri && i<5; i++) { await new Promise(resolve => setTimeout(resolve,120)); uri=recorder.uri; }
          return uri;
        } finally {
          if (!recorder.isRecording) {
            unregister.current?.(); unregister.current=null;
            if (!preserveMode.current) await setAudioModeAsync({ allowsRecording:false,playsInSilentMode:true });
          }
        }
      },
      changed: (recording,uri,reason) => {
        if (!alive) return;
        setIsRecording(recording);
        if (recording) { setAudioUri(null); setRecordingNotice(null); }
        if (uri) { try { account.current?.assertCurrent(); setAudioUri(uri); } catch { /* Old account never receives completed audio. */ } }
        if (reason === 'limit') setRecordingNotice('Recording stopped at 29 seconds. You can review it or record again.');
        if (reason === 'interrupted') setRecordingNotice('Recording was interrupted. Return and record again.');
      },
      failed: () => { if (alive) setRecordingNotice('Recording could not be finalized. Please record again.'); },
    },SPEECH_POLICY.recordingLimitMs);
    session.current=lifecycle;
    const listener=AppState.addEventListener('change',state => {
      if (state !== 'active') { preserveMode.current=false; void lifecycle.stop('interrupted').catch(() => undefined); }
    });
    return () => {
      alive=false; listener.remove(); preserveMode.current=false; unregister.current?.();
      lifecycle.dispose(); if (session.current===lifecycle) session.current=null;
    };
  },[recorder]);

  useFocusEffect(useCallback(() => {
    screenActive.current=true;
    return () => {
    screenActive.current=false;
    preserveMode.current=false;
    void session.current?.stop('discard').catch(() => undefined);
    stopSpeech();
    };
  },[]));

  const startRecording = useCallback(async () => {
    if (!session.current) throw new Error('Recorder is initializing. Please retry.');
    // Await another screen's recorder before claiming the microphone.
    if (!account.current || account.current.owner !== captureAccount().owner) account.current=captureAccount();
    stopSpeech();
    const lifecycle=session.current;
    try {
      // Ask before lifecycle.start(): the native permission dialog may emit a
      // background event, which must not cancel our own pending preparation.
      const permission=await AudioModule.requestRecordingPermissionsAsync();
      account.current?.assertCurrent();
      if(!permission.granted)throw new Error('Microphone permission is required to record.');
      if(!screenActive.current||session.current!==lifecycle||AppState.currentState!=='active')throw new Error('Return to this screen to record.');
      if (!unregister.current) {
        await stopActiveRecorder();
        unregister.current=registerActiveRecorder(() => lifecycle.stop());
      }
      preserveMode.current=false;
      await lifecycle.start();
    }
    catch (error) {
      unregister.current?.(); unregister.current=null;
      setRecordingNotice(error instanceof Error ? error.message : 'Recording could not start.');
      throw error;
    }
  },[]);
  const stopRecording = useCallback(async (options?: { preserveRecordingSession?: boolean; discard?: boolean }) => {
    preserveMode.current=options?.preserveRecordingSession ?? false;
    try { return await session.current?.stop(options?.discard ? 'discard' : 'manual') ?? null; }
    catch (error) { setRecordingNotice('Recording could not be finalized. Tap stop again or leave this screen.'); throw error; }
  },[]);
  return { isRecording,audioUri,recordingNotice,startRecording,stopRecording };
}
