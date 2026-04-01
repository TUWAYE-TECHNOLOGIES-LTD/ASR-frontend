import { useState } from "react";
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
  bitRate: 128000,
  android: {
    outputFormat: "mpeg4" as const,
    audioEncoder: "aac" as const,
  },
  ios: {
    outputFormat: IOSOutputFormat.MPEG4AAC,
    audioQuality: AudioQuality.MAX,
    linearPCMBitDepth: 16,
    linearPCMIsBigEndian: false,
    linearPCMIsFloat: false,
  },
  web: {
    mimeType: "audio/webm",
    bitsPerSecond: 128000,
  },
};

export function useAudioRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [audioUri, setAudioUri] = useState<string | null>(null);

  const recorder = useExpoAudioRecorder(RECORDING_OPTIONS as any);

  const startRecording = async () => {
    try {
      const { granted } = await AudioModule.requestRecordingPermissionsAsync();
      if (!granted) {
        Alert.alert("Permission required", "Please enable microphone access to record audio.");
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      setAudioUri(null);
      await recorder.prepareToRecordAsync();
      recorder.record();
      setIsRecording(true);
    } catch (error) {
      console.error("Failed to start recording", error);
      Alert.alert("Recording error", "Unable to start recording. Please try again.");
    }
  };

  const stopRecording = async () => {
    try {
      await recorder.stop();
      const uri = recorder.uri;
      console.log("Recording URI:", uri);
      if (uri) setAudioUri(uri);
      // Reset audio mode so playback goes through speaker, not earpiece
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
    } catch (error) {
      console.error("Failed to stop recording", error);
      Alert.alert("Recording error", "Unable to stop recording. Please try again.");
    } finally {
      setIsRecording(false);
    }
  };

  return { isRecording, audioUri, startRecording, stopRecording };
}
