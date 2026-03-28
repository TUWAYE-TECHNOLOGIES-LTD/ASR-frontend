import { useState, useRef } from "react";
import {
  AudioModule,
  IOSOutputFormat,
  AudioQuality,
  useAudioRecorder as useExpoAudioRecorder,
  RecordingPresets,
} from "expo-audio";
import { Alert } from "react-native";

// LinearPCM on iOS produces a true WAV file that soundfile/librosa can decode.
// Android has no WAV encoder in expo-audio; aac_adts is the most compatible fallback.
const WAV_RECORDING_OPTIONS = {
  extension: ".wav",
  sampleRate: 16000,
  numberOfChannels: 1,
  bitRate: 256000,
  android: {
    outputFormat: "aac_adts" as const,
    audioEncoder: "aac" as const,
  },
  ios: {
    outputFormat: IOSOutputFormat.LINEARPCM,
    audioQuality: AudioQuality.MAX,
    linearPCMBitDepth: 16,
    linearPCMIsBigEndian: false,
    linearPCMIsFloat: false,
  },
  web: {
    mimeType: "audio/wav",
    bitsPerSecond: 256000,
  },
};

export function useAudioRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [audioUri, setAudioUri] = useState<string | null>(null);
  const recordingRef = useRef<any>(null);

  const recorder = useExpoAudioRecorder(WAV_RECORDING_OPTIONS as any);

  const startRecording = async () => {
    try {
      const result = await recorder.record();
      if (result) {
        recordingRef.current = result;
        setIsRecording(true);
        setAudioUri(null);
      }
    } catch (err) {
      console.error("Failed to start recording:", err);
    }
  };

  const stopRecording = async () => {
    try {
      if (!recordingRef.current) return;

      await recorder.stop();
      const uri = recordingRef.current.uri || recordingRef.current.getURI?.();
      recordingRef.current = null;
      setIsRecording(false);

      if (uri) setAudioUri(uri);
    } catch (err) {
      console.error("Failed to stop recording:", err);
    }
  };

  return { isRecording, audioUri, startRecording, stopRecording };
}
