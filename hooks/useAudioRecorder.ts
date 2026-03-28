import {
  AudioModule,
  IOSOutputFormat,
  AudioQuality,
  useAudioRecorder as useExpoAudioRecorder,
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
  const recordingRef = useRef<any>(null);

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
      if (!recordingRef.current) return;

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
