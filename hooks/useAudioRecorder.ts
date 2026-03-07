import { Audio } from "expo-av";
import { useEffect, useState } from "react";
import { Alert } from "react-native";

export function useAudioRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [audioUri, setAudioUri] = useState<string | null>(null);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);

  useEffect(() => {
    return () => {
      if (recording) {
        recording.stopAndUnloadAsync().catch(() => undefined);
      }
    };
  }, [recording]);

  const startRecording = async () => {
    try {
      const { granted } = await Audio.requestPermissionsAsync();
      if (!granted) {
        Alert.alert(
          "Permission required",
          "Please enable microphone access to record audio.",
        );
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });

      const WAV_OPTIONS: Audio.RecordingOptions = {
        android: {
          extension: ".wav",
          outputFormat: Audio.AndroidOutputFormat.DEFAULT,
          audioEncoder: Audio.AndroidAudioEncoder.DEFAULT,
          sampleRate: 16000,
          numberOfChannels: 1,
          bitRate: 256000,
        },
        ios: {
          extension: ".wav",
          audioQuality: Audio.IOSAudioQuality.HIGH,
          sampleRate: 16000,
          numberOfChannels: 1,
          bitRate: 256000,
          linearPCMBitDepth: 16,
          linearPCMIsBigEndian: false,
          linearPCMIsFloat: false,
        },
        web: { mimeType: "audio/wav", bitsPerSecond: 256000 },
      };

      const { recording: newRecording } =
        await Audio.Recording.createAsync(WAV_OPTIONS);

      setRecording(newRecording);
      setIsRecording(true);
      setAudioUri(null);
    } catch (error) {
      console.error("Failed to start recording", error);
      Alert.alert(
        "Recording error",
        "Unable to start recording. Please try again.",
      );
    }
  };

  const stopRecording = async () => {
    if (!recording) return;

    try {
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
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
      setRecording(null);
    }
  };

  return { isRecording, audioUri, startRecording, stopRecording };
}
