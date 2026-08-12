import { Ionicons } from "@expo/vector-icons";
import { ResizeMode, Video } from "expo-av";
import React, { useRef, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View, ViewStyle } from "react-native";
import ExerciseIllustration from "./ExerciseIllustration";

interface ExerciseVideoPlayerProps {
  videoUri?: string;
  localVideoAsset?: any;
  fallbackIcon?: string;
  isPlaying?: boolean;
  isMuted?: boolean;
  rate?: number; // 1.0 or 0.5 for slow motion
  style?: ViewStyle;
}

export default function ExerciseVideoPlayer({
  videoUri,
  localVideoAsset,
  fallbackIcon = "medical-outline",
  isPlaying = true,
  isMuted: initialMuted = false,
  rate = 1.0,
  style,
}: ExerciseVideoPlayerProps) {
  const videoRef = useRef<Video>(null);
  const [videoError, setVideoError] = useState(false);
  const [muted, setMuted] = useState(initialMuted);

  const videoSource = localVideoAsset || (videoUri ? { uri: videoUri } : null);

  if (!videoSource || videoError) {
    return (
      <View style={[styles.container, style]}>
        <ExerciseIllustration fallbackIcon={fallbackIcon} isPlaying={isPlaying} />
      </View>
    );
  }

  return (
    <View style={[styles.container, style]}>
      <Video
        ref={videoRef}
        source={videoSource}
        style={styles.video}
        resizeMode={ResizeMode.COVER}
        isLooping
        shouldPlay={isPlaying}
        isMuted={muted}
        rate={rate}
        onError={() => setVideoError(true)}
      />

      {/* Mute / Unmute Audio Toggle Overlay */}
      <TouchableOpacity
        style={styles.muteBtn}
        onPress={() => setMuted((prev) => !prev)}
        activeOpacity={0.8}
        accessibilityLabel={muted ? "Unmute video audio" : "Mute video audio"}
        accessibilityRole="button"
      >
        <Ionicons
          name={muted ? "volume-mute-outline" : "volume-high-outline"}
          size={16}
          color="#FFFFFF"
        />
        <Text style={styles.muteBtnText}>{muted ? "Muted" : "Sound On"}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    height: 180,
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: "#0F172A",
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  video: {
    width: "100%",
    height: "100%",
  },
  muteBtn: {
    position: "absolute",
    bottom: 10,
    left: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  muteBtnText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
});
