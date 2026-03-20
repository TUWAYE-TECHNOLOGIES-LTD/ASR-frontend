import {
  AudioModule,
  RecordingPresets,
  useAudioRecorder as useExpoAudioRecorder,
} from "expo-audio";
import { useState } from "react";
import { Alert } from "react-native";

export function useAudioRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [audioUri, setAudioUri] = useState<string | null>(null);

  const recorder = useExpoAudioRecorder(RecordingPresets.HIGH_QUALITY);

  // expo-audio manages the recorder lifecycle internally — no manual cleanup needed

  const startRecording = async () => {
    try {
      const { granted } = await AudioModule.requestRecordingPermissionsAsync();
      if (!granted) {
        Alert.alert(
          "Permission required",
          "Please enable microphone access to record audio.",
        );
        return;
      }

      setAudioUri(null);
      await recorder.prepareToRecordAsync();
      recorder.record();
      setIsRecording(true);
    } catch (error) {
      console.error("Failed to start recording", error);
      Alert.alert(
        "Recording error",
        "Unable to start recording. Please try again.",
      );
    }
  };

  const stopRecording = async () => {
    try {
      await recorder.stop();
      const uri = recorder.uri;
      if (uri) {
        setAudioUri(uri);
      }
    } catch (error) {
      console.error("Failed to stop recording", error);
      Alert.alert(
        "Recording error",
        "Unable to stop recording. Please try again.",
      );
    } finally {
      setIsRecording(false);
    }
  };

  return { isRecording, audioUri, startRecording, stopRecording };
}
