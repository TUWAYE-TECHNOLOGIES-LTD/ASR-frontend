import { useEffect, useState } from 'react';
import { Alert, Platform } from 'react-native';
import { Audio } from 'expo-av';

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
        Alert.alert('Permission required', 'Please enable microphone access to record audio.');
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        interruptionModeIOS: Audio.InterruptionModeIOS.DoNotMix,
        shouldDuckAndroid: true,
        interruptionModeAndroid: Audio.InterruptionModeAndroid.DoNotMix,
        playThroughEarpieceAndroid: false,
      });

      const { recording: newRecording } = await Audio.Recording.createAsync(
        Platform.select({
          ios: Audio.RecordingOptionsPresets.HIGH_QUALITY,
          android: Audio.RecordingOptionsPresets.HIGH_QUALITY,
          default: Audio.RecordingOptionsPresets.HIGH_QUALITY,
        })
      );

      setRecording(newRecording);
      setIsRecording(true);
      setAudioUri(null);
    } catch (error) {
      console.error('Failed to start recording', error);
      Alert.alert('Recording error', 'Unable to start recording. Please try again.');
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
      console.error('Failed to stop recording', error);
      Alert.alert('Recording error', 'Unable to stop recording. Please try again.');
    } finally {
      setIsRecording(false);
      setRecording(null);
    }
  };

  return { isRecording, audioUri, startRecording, stopRecording };
}
