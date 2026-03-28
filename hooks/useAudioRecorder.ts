import { useState, useRef } from "react";
import { Alert, Platform } from "react-native";
import * as FileSystem from "expo-file-system/legacy";
import { useAudioRecorder as useExpoAudioRecorder } from "expo-audio";
import * as Linking from "expo-linking";

export function useAudioRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [audioUri, setAudioUri] = useState<string | null>(null);

  // Web: MediaRecorder refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // Native: Expo Audio Recorder
  const recorder = useExpoAudioRecorder({
    extension: ".m4a",
    sampleRate: 16000,
    numberOfChannels: 1,
    bitRate: 128000,
  });

  const startRecording = async () => {
    try {
      // WEB PLATFORM
      if (Platform.OS === "web") {
        if (
          typeof navigator !== "undefined" &&
          navigator.mediaDevices?.getUserMedia
        ) {
          try {
            const stream = await navigator.mediaDevices.getUserMedia({
              audio: {
                echoCancellation: true,
                noiseSuppression: true,
                sampleRate: 16000,
              },
            });

            streamRef.current = stream;
            chunksRef.current = [];

            const mediaRecorder = new MediaRecorder(stream, {
              mimeType: "audio/webm;codecs=opus",
            });

            mediaRecorder.ondataavailable = (event) => {
              if (event.data.size > 0) {
                chunksRef.current.push(event.data);
              }
            };

            mediaRecorder.onstop = () => {
              const blob = new Blob(chunksRef.current, { type: "audio/wav" });
              const url = URL.createObjectURL(blob);
              setAudioUri(url);
              stream.getTracks().forEach((track) => track.stop());
            };

            mediaRecorderRef.current = mediaRecorder;
            mediaRecorder.start();
            setIsRecording(true);
          } catch (err: any) {
            console.error("Microphone access error:", err);
            Alert.alert(
              "Microphone Access",
              "Please allow microphone access to use the recording feature.",
            );
          }
        } else {
          Alert.alert("Error", "Could not access microphone.");
        }
      }
      // NATIVE PLATFORMS (iOS, Android)
      else {
        try {
          await recorder.prepareToRecordAsync();
          await recorder.record();
          setIsRecording(true);
          setAudioUri(null);
        } catch (err: any) {
          console.error("Failed to start recording:", err);
          const errorMsg = err.message || err.toString();

          if (
            errorMsg.includes("RECORD_AUDIO") ||
            errorMsg.includes("permission")
          ) {
            Alert.alert(
              "Microphone Permission Required",
              Platform.OS === "android"
                ? "Please enable microphone permission for this app:\n\n1. Go to Settings\n2. Find 'Apps' or 'Applications'\n3. Find 'Expo Go'\n4. Tap 'Permissions'\n5. Enable 'Microphone'\n6. Return to this app"
                : "Please enable microphone permission in Settings > Privacy > Microphone",
              [
                { text: "OK", onPress: () => {}, style: "default" },
                {
                  text: Platform.OS === "ios" ? "Open Settings" : "Close",
                  onPress: () => {
                    if (Platform.OS === "ios") {
                      Linking.openURL("app-settings://privacy/microphone");
                    }
                  },
                },
              ],
            );
          } else {
            Alert.alert(
              "Error",
              "Could not start recording. Please try again.",
            );
          }
        }
      }
    } catch (err) {
      console.error("Failed to start recording:", err);
      Alert.alert("Error", "Could not start recording. Please try again.");
    }
  };

  const stopRecording = async () => {
    try {
      // WEB PLATFORM
      if (Platform.OS === "web") {
        const mediaRecorder = mediaRecorderRef.current;
        const stream = streamRef.current;

        if (mediaRecorder && mediaRecorder.state !== "inactive") {
          mediaRecorder.stop();
          setIsRecording(false);
        }

        if (stream) {
          stream.getTracks().forEach((track) => track.stop());
          streamRef.current = null;
        }
      }
      // NATIVE PLATFORMS
      else {
        try {
          const currentStatus = await recorder.getStatus();
          console.log("Recorder status before stop:", currentStatus);

          if (currentStatus?.isRecording) {
            await recorder.stop();
            setIsRecording(false);

            // Give it a moment to finalize, then get the URI from status
            await new Promise((resolve) => setTimeout(resolve, 200));
            const result = await recorder.getStatus();
            console.log("Recording stopped, result:", result);

            if (result?.url) {
              // The recording URI from expo-audio is temporary
              // Copy it to a persistent location before returning
              let recordingUri = result.url;
              console.log("Original recording URI:", recordingUri);

              // Ensure file:// prefix for Android compatibility
              if (!recordingUri.startsWith("file://")) {
                recordingUri = `file://${recordingUri}`;
              }
              console.log("File URI with prefix:", recordingUri);

              // Create persistent directory if needed
              const persistentDir = `${FileSystem.documentDirectory}Audio`;
              try {
                await FileSystem.makeDirectoryAsync(persistentDir, {
                  intermediates: true,
                });
              } catch (err: any) {
                if (!err?.message?.includes("already exists")) {
                  throw err;
                }
              }

              // Generate unique filename
              const fileName = `recording-${Date.now()}.m4a`;
              const persistentUri = `${persistentDir}/${fileName}`;

              // Copy file to persistent location
              console.log(
                "Attempting to copy from:",
                recordingUri,
                "to:",
                persistentUri,
              );
              await FileSystem.copyAsync({
                from: recordingUri,
                to: persistentUri,
              });

              console.log(
                "Copied recording to persistent location:",
                persistentUri,
              );
              setAudioUri(persistentUri);
            }
          }
        } catch (err: any) {
          console.error("Failed to stop recording:", err);
          setIsRecording(false);
          Alert.alert("Error", "Could not stop recording. Please try again.");
        }
      }
    } catch (err) {
      console.error("Failed to stop recording:", err);
      setIsRecording(false);
    }
  };

  return { isRecording, audioUri, startRecording, stopRecording };
}
