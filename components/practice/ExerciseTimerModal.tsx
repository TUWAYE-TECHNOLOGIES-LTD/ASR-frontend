import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  Vibration,
  View,
} from "react-native";
import { colors } from "../../constants/colors";
import ExerciseVideoPlayer from "./ExerciseVideoPlayer";

interface Exercise {
  id: string;
  title: string;
  description: string;
  duration?: string;
  icon: string;
  illustration_url?: string;
  video_url?: string;
  localVideoAsset?: any;
}

interface ExerciseTimerModalProps {
  visible: boolean;
  exercise: Exercise | null;
  onComplete: () => void;
  onSkip: () => void;
  onClose: () => void;
}

export default function ExerciseTimerModal({
  visible,
  exercise,
  onComplete,
  onSkip,
  onClose,
}: ExerciseTimerModalProps) {
  // Modal Workflow State: "preview" -> "practice"
  const [modalMode, setModalMode] = useState<"preview" | "practice">("preview");
  const [playbackRate, setPlaybackRate] = useState<number>(1.0); // 1.0x or 0.5x

  const [timeLeft, setTimeLeft] = useState(30);
  const [isPaused, setIsPaused] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);

  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const checkmarkScale = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(1)).current;
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const handleComplete = useCallback(() => {
    setIsCompleted(true);
    Vibration.vibrate([0, 100, 50, 100]);

    Animated.sequence([
      Animated.spring(checkmarkScale, {
        toValue: 1.2,
        useNativeDriver: true,
        friction: 4,
      }),
      Animated.spring(checkmarkScale, {
        toValue: 1,
        useNativeDriver: true,
        friction: 6,
      }),
    ]).start();
  }, [checkmarkScale]);

  useEffect(() => {
    if (!visible || !isCompleted) return;
    const timeout = setTimeout(() => onCompleteRef.current(), 1500);
    return () => clearTimeout(timeout);
  }, [visible, exercise, isCompleted]);

  useEffect(() => {
    if (visible && exercise) {
      // Reset state on modal open
      setModalMode("preview");
      setPlaybackRate(1.0);
      setTimeLeft(30);
      setIsPaused(false);
      setIsCompleted(false);
      progressAnim.setValue(1);
      checkmarkScale.setValue(0);

      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          useNativeDriver: true,
          friction: 8,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      scaleAnim.setValue(0);
      fadeAnim.setValue(0);
    }
  }, [visible, exercise]);

  // Active Practice Timer Countdown
  useEffect(() => {
    if (!visible || !exercise || modalMode !== "practice" || isPaused || isCompleted) {
      return;
    }

    const timeout = setTimeout(() => {
      const nextTime = timeLeft - 1;
      setTimeLeft(nextTime);
      progressAnim.setValue(nextTime / 30);
      if (nextTime === 0) {
        handleComplete();
      } else if (nextTime <= 3) {
        Vibration.vibrate(100);
      }
    }, 1000);

    return () => clearTimeout(timeout);
  }, [visible, exercise, modalMode, isPaused, isCompleted, handleComplete, progressAnim, timeLeft]);

  const startPracticeMode = () => {
    setModalMode("practice");
    setIsPaused(false);
    setTimeLeft(30);
  };

  const togglePause = () => {
    setIsPaused((prev) => !prev);
  };

  const toggleSpeed = () => {
    setPlaybackRate((prev) => (prev === 1.0 ? 0.5 : 1.0));
  };

  const handleSkipPress = () => {
    Vibration.vibrate(50);
    onSkip();
  };

  const handleClosePress = () => {
    Vibration.vibrate(50);
    onClose();
  };

  if (!exercise) return null;

  const illustrationUri = exercise.illustration_url?.trim();
  // The admin editor also stores uploaded videos in illustration_url.
  const legacyVideoUri = illustrationUri && /\.(mp4|webm|mov)(?:[?#]|$)/i.test(illustrationUri)
    ? illustrationUri
    : undefined;
  const videoUri = exercise.video_url?.trim() || legacyVideoUri;

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={true}
      statusBarTranslucent
      onRequestClose={handleClosePress}
    >
      <View style={styles.overlay}>
        <Animated.View
          style={[
            styles.container,
            {
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          {/* Top Bar Header */}
          <View style={styles.headerRow}>
            <View style={styles.modeBadge}>
              <MaterialCommunityIcons
                name={modalMode === "preview" ? "play-box-outline" : "timer-outline"}
                size={14}
                color="#00A8E8"
              />
              <Text style={styles.modeBadgeText}>
                {modalMode === "preview" ? "CLINICAL DEMO PREVIEW" : "ACTIVE PRACTICE (30s)"}
              </Text>
            </View>

            <TouchableOpacity
              onPress={handleClosePress}
              style={styles.closeBtn}
              hitSlop={10}
            >
              <Ionicons name="close" size={24} color="#64748B" />
            </TouchableOpacity>
          </View>

          {/* 1. Continuous Video Demonstration Player */}
          <View style={styles.videoWrap}>
            <ExerciseVideoPlayer
              key={JSON.stringify([exercise.id, videoUri, illustrationUri])}
              videoUri={videoUri}
              illustrationUri={legacyVideoUri ? undefined : illustrationUri}
              silentLoop
              localVideoAsset={exercise.localVideoAsset}
              fallbackIcon={exercise.icon}
              isPlaying={visible && !isPaused && !isCompleted}
              rate={playbackRate}
            />

            {/* Slow-Motion Speed Control Toggle */}
            {(videoUri || exercise.localVideoAsset) && <TouchableOpacity
              style={styles.speedToggleBtn}
              onPress={toggleSpeed}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons name="speedometer" size={14} color="#FFFFFF" />
              <Text style={styles.speedToggleText}>{playbackRate === 0.5 ? "0.5x Slow-Mo" : "1.0x Speed"}</Text>
            </TouchableOpacity>}
          </View>

          {/* Title & Instructions */}
          <View style={styles.infoWrap}>
            <Text style={styles.title}>{exercise.title}</Text>
            <Text style={styles.description}>{exercise.description}</Text>
          </View>

          {/* MODE 1: PREVIEW DEMO VIEW */}
          {modalMode === "preview" && (
            <View style={styles.previewActionWrap}>
              <View style={styles.targetBadge}>
                <Ionicons name="fitness-outline" size={16} color="#059669" />
                <Text style={styles.targetBadgeText}>Target: Facial & Oral Muscle Activation</Text>
              </View>

              <TouchableOpacity
                style={styles.beginPracticeBtn}
                onPress={startPracticeMode}
                activeOpacity={0.85}
              >
                <Ionicons name="play-circle" size={24} color="#FFFFFF" />
                <Text style={styles.beginPracticeBtnText}>Begin Practice Session (30s)</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* MODE 2: ACTIVE PRACTICE COUNTDOWN VIEW */}
          {modalMode === "practice" && (
            <>
              {!isCompleted ? (
                <View style={styles.timerContent}>
                  {/* Countdown Timer Row */}
                  <View style={styles.timerRow}>
                    <View style={styles.timerBadge}>
                      <Text style={styles.timeVal}>{timeLeft}</Text>
                      <Text style={styles.timeLabel}>sec left</Text>
                    </View>

                    <TouchableOpacity
                      onPress={togglePause}
                      style={[styles.controlBtn, isPaused && styles.controlBtnPaused]}
                      activeOpacity={0.8}
                    >
                      <Ionicons
                        name={isPaused ? "play" : "pause"}
                        size={22}
                        color="#FFFFFF"
                      />
                      <Text style={styles.controlBtnText}>{isPaused ? "Resume" : "Pause"}</Text>
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity
                    onPress={handleSkipPress}
                    style={styles.skipBtn}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.skipBtnText}>Skip Drill</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <Animated.View
                  style={[
                    styles.completionWrap,
                    { transform: [{ scale: checkmarkScale }] },
                  ]}
                >
                  <Ionicons name="checkmark-circle" size={54} color="#10B981" />
                  <Text style={styles.completionText}>30-second timer finished</Text>
                </Animated.View>
              )}
            </>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    justifyContent: "center",
    alignItems: "center",
    padding: 18,
  },
  container: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 20,
    alignItems: "center",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  headerRow: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  modeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#F0F9FF",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  modeBadgeText: { fontSize: 10, fontWeight: "800", color: "#00A8E8", letterSpacing: 0.5 },
  closeBtn: { padding: 4 },

  /* Video Wrap */
  videoWrap: {
    width: "100%",
    position: "relative",
    marginBottom: 14,
  },
  speedToggleBtn: {
    position: "absolute",
    top: 10,
    right: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  speedToggleText: { color: "#FFFFFF", fontSize: 11, fontWeight: "700" },

  /* Info */
  infoWrap: { width: "100%", alignItems: "center", marginBottom: 16 },
  title: { fontSize: 18, fontWeight: "800", color: "#0F172A", textAlign: "center" },
  description: { fontSize: 13, color: "#64748B", textAlign: "center", marginTop: 4, lineHeight: 18 },

  /* Preview View */
  previewActionWrap: { width: "100%", gap: 12, marginTop: 4 },
  targetBadge: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#ECFDF5",
    paddingVertical: 8,
    borderRadius: 12,
  },
  targetBadgeText: { fontSize: 12, fontWeight: "700", color: "#059669" },
  beginPracticeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#00A8E8",
    paddingVertical: 14,
    borderRadius: 16,
  },
  beginPracticeBtnText: { color: "#FFFFFF", fontSize: 15, fontWeight: "800" },

  /* Active Practice View */
  timerContent: { width: "100%", alignItems: "center", gap: 12 },
  timerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    backgroundColor: "#F8FAFC",
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  timerBadge: { flexDirection: "row", alignItems: "baseline", gap: 6 },
  timeVal: { fontSize: 26, fontWeight: "800", color: "#0F172A" },
  timeLabel: { fontSize: 12, fontWeight: "700", color: "#64748B" },
  controlBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#00A8E8",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  controlBtnPaused: { backgroundColor: "#F59E0B" },
  controlBtnText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
  skipBtn: { paddingVertical: 6 },
  skipBtnText: { fontSize: 12, fontWeight: "700", color: "#94A3B8" },

  /* Completion */
  completionWrap: { alignItems: "center", paddingVertical: 12, gap: 8 },
  completionText: { fontSize: 18, fontWeight: "800", color: "#10B981" },
});
