import { useRef, useState } from "react";
import {
  AudioModule,
  IOSOutputFormat,
  AudioQuality,
  useAudioRecorder as useExpoAudioRecorder,
  setAudioModeAsync,
} from "expo-audio";
import { Alert } from "react-native";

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
  const isRecordingRef = useRef(false);
  const audioUriRef = useRef<string | null>(null);
  const stopInProgressRef = useRef(false);
  const stopPromiseRef = useRef<Promise<string | null> | null>(null);

  const recorder = useExpoAudioRecorder(RECORDING_OPTIONS as any);

  const startRecording = async () => {
    try {
      const { granted } = await AudioModule.requestRecordingPermissionsAsync();
      if (!granted) {
        Alert.alert(
          "Permission required",
          "Please enable microphone access to record audio.",
        );
        throw new Error("Microphone permission was not granted");
      }
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });
      setAudioUri(null);
      audioUriRef.current = null;
      await recorder.prepareToRecordAsync();
      recorder.record();
      isRecordingRef.current = true;
      setIsRecording(true);
    } catch (error) {
      console.error("Failed to start recording", error);
      Alert.alert(
        "Recording error",
        "Unable to start recording. Please try again.",
      );
      throw error instanceof Error
        ? error
        : new Error("Unable to start recording");
    }
  };

  const waitForRecorderUri = async (): Promise<string | null> => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      if (recorder.uri) return recorder.uri;
      await new Promise((resolve) => setTimeout(resolve, 120));
    }
    return null;
  };

  type StopRecordingOptions = {
    /** Keep mic session active — used when rotating realtime chunks */
    preserveRecordingSession?: boolean;
  };

  const stopRecording = async (
    options?: StopRecordingOptions,
  ): Promise<string | null> => {
    const preserveRecordingSession = options?.preserveRecordingSession ?? false;
    if (stopInProgressRef.current && stopPromiseRef.current) {
      return stopPromiseRef.current;
    }

    if (!isRecordingRef.current) {
      // Guard duplicate stop calls in chunk-rotation races without spamming logs.
      return recorder.uri ?? audioUriRef.current ?? null;
    }

    stopInProgressRef.current = true;
    const stopPromise = (async () => {
      try {
        await recorder.stop();
        const uri = (await waitForRecorderUri()) ?? recorder.uri;
        console.log("Recording URI:", uri);
        if (uri) {
          audioUriRef.current = uri;
          setAudioUri(uri);
        }
        if (!preserveRecordingSession) {
          await setAudioModeAsync({
            allowsRecording: false,
            playsInSilentMode: true,
          });
        }
        return uri ?? audioUriRef.current ?? null;
      } catch (error) {
        const uri =
          audioUriRef.current ?? (await waitForRecorderUri()) ?? recorder.uri ?? null;
        const message = error instanceof Error ? error.message : String(error);
        const stopRace =
          message.includes("stop failed") ||
          message.includes("AudioRecorder.stop") ||
          message.includes("already stopped");

        if (stopRace) {
          console.warn("Recorder stop raced with chunk rotation", error);
          if (!preserveRecordingSession) {
            await setAudioModeAsync({
              allowsRecording: false,
              playsInSilentMode: true,
            });
          }
          if (uri) setAudioUri(uri);
          return uri;
        }

        console.error("Failed to stop recording", error);
        Alert.alert(
          "Recording error",
          "Unable to stop recording. Please try again.",
        );
        return uri;
      } finally {
        stopInProgressRef.current = false;
        stopPromiseRef.current = null;
        isRecordingRef.current = false;
        setIsRecording(false);
      }
    })();

    stopPromiseRef.current = stopPromise;
    return stopPromise;
  };

  return { isRecording, audioUri, startRecording, stopRecording };
}
