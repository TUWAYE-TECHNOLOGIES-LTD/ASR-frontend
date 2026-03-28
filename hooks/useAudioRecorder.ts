<<<<<<< Updated upstream
import {
  AudioModule,
  RecordingPresets,
  useAudioRecorder as useExpoAudioRecorder,
=======
import { useState } from "react";
import {
  AudioModule,
  IOSOutputFormat,
  AudioQuality,
  useAudioRecorder as useExpoAudioRecorder,
  setAudioModeAsync,
>>>>>>> Stashed changes
} from "expo-audio";
import { useState } from "react";
import { Alert } from "react-native";

<<<<<<< Updated upstream
=======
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

>>>>>>> Stashed changes
export function useAudioRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [audioUri, setAudioUri] = useState<string | null>(null);

<<<<<<< Updated upstream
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

=======
  const recorder = useExpoAudioRecorder(RECORDING_OPTIONS as any);

  const startRecording = async () => {
    try {
      const permission = await AudioModule.requestRecordingPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Permission required", "Microphone access is needed to record.");
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
>>>>>>> Stashed changes
      setAudioUri(null);
      await recorder.prepareToRecordAsync();
      recorder.record();
      setIsRecording(true);
<<<<<<< Updated upstream
    } catch (error) {
      console.error("Failed to start recording", error);
      Alert.alert(
        "Recording error",
        "Unable to start recording. Please try again.",
      );
=======
    } catch (err) {
      console.error("Failed to start recording:", err);
>>>>>>> Stashed changes
    }
  };

  const stopRecording = async () => {
    try {
      await recorder.stop();
<<<<<<< Updated upstream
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
=======
      setIsRecording(false);
      const uri = recorder.uri;
      console.log("Recording URI:", uri);
      if (uri) setAudioUri(uri);
    } catch (err) {
      console.error("Failed to stop recording:", err);
>>>>>>> Stashed changes
    }
  };

  return { isRecording, audioUri, startRecording, stopRecording };
}
