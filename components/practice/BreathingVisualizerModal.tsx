import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  Vibration,
  View,
} from "react-native";
import ExerciseVideoPlayer from "./ExerciseVideoPlayer";

export interface BreathingExercise {
  id: string;
  type?: string;
  title: string;
  description: string;
  illustration_url?: string;
  video_url?: string;
  icon?: string;
  config?: {
    inhale?: number;
    hold?: number;
    exhale?: number;
    hold_out?: number;
    cycles?: number;
  };
}

interface BreathingVisualizerModalProps {
  visible: boolean;
  exercise: BreathingExercise | null;
  onComplete: () => void;
  onClose: () => void;
}

export default function BreathingVisualizerModal({
  visible,
  exercise,
  onComplete,
  onClose,
}: BreathingVisualizerModalProps) {
  // Modal Mode: "preview" -> "practice"
  const [mode, setMode] = useState<"preview" | "practice">("preview");
  const [phase, setPhase] = useState<"inhale" | "hold" | "exhale" | "hold_out">("inhale");
  const [countdown, setCountdown] = useState<number>(4);
  const [currentCycle, setCurrentCycle] = useState<number>(1);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);

  // Animated Rings for Biofeedback Pulse
  const outerRingAnim = useRef(new Animated.Value(1)).current;
  const coreRingAnim = useRef(new Animated.Value(1)).current;
  const pulseOpacity = useRef(new Animated.Value(0.4)).current;
  const checkmarkScale = useRef(new Animated.Value(0)).current;

  const config = useMemo(() => {
    if (!exercise?.config) {
      return { inhale: 4, hold: 4, exhale: 4, hold_out: 4, cycles: 3 };
    }
    return {
      inhale: exercise.config.inhale || 4,
      hold: exercise.config.hold || 4,
      exhale: exercise.config.exhale || 4,
      hold_out: exercise.config.hold_out || 0,
      cycles: exercise.config.cycles || 3,
    };
  }, [exercise]);

  // Phase Colors based on clinical research
  const getPhaseColor = () => {
    switch (phase) {
      case "inhale":
        return "#00A8E8"; // Cool Cyan
      case "hold":
        return "#F59E0B"; // Warm Amber
      case "exhale":
        return "#10B981"; // Calming Emerald
      case "hold_out":
        return "#6366F1"; // Deep Indigo
    }
  };

  const getPhaseTitle = () => {
    switch (phase) {
      case "inhale":
        return "Inhale Deeply (Belly Expansion)";
      case "hold":
        return "Hold Air Pressure";
      case "exhale":
        return "Exhale Slowly & Steadily";
      case "hold_out":
        return "Pause & Rest";
    }
  };

  // Reset and initialization on modal visibility
  useEffect(() => {
    if (visible && exercise) {
      setMode("preview");
      setPhase("inhale");
      setCountdown(config.inhale);
      setCurrentCycle(1);
      setIsPaused(false);
      setIsCompleted(false);
      outerRingAnim.setValue(1);
      coreRingAnim.setValue(1);
      checkmarkScale.setValue(0);
    }
  }, [visible, exercise]);

  const runPhaseAnimation = useCallback(
    (targetPhase: "inhale" | "hold" | "exhale" | "hold_out", durationSec: number) => {
      let outerScale = 1.35;
      let coreScale = 1.25;

      if (targetPhase === "exhale" || targetPhase === "hold_out") {
        outerScale = 0.9;
        coreScale = 0.85;
      } else if (targetPhase === "hold") {
        outerScale = 1.4;
        coreScale = 1.3;
      }

      Animated.parallel([
        Animated.timing(outerRingAnim, {
          toValue: outerScale,
          duration: durationSec * 1000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(coreRingAnim, {
          toValue: coreScale,
          duration: durationSec * 1000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]).start();
    },
    [outerRingAnim, coreRingAnim],
  );

  // Active Practice Loop Timer
  useEffect(() => {
    if (!visible || !exercise || mode !== "practice" || isPaused || isCompleted) {
      return;
    }

    runPhaseAnimation(phase, countdown);

    const interval = setInterval(() => {
      setCountdown((prevCount) => {
        if (prevCount > 1) {
          return prevCount - 1;
        }

        // Transition to Next Phase
        if (phase === "inhale") {
          if (config.hold > 0) {
            setPhase("hold");
            runPhaseAnimation("hold", config.hold);
            return config.hold;
          } else {
            setPhase("exhale");
            runPhaseAnimation("exhale", config.exhale);
            return config.exhale;
          }
        } else if (phase === "hold") {
          setPhase("exhale");
          runPhaseAnimation("exhale", config.exhale);
          return config.exhale;
        } else if (phase === "exhale") {
          if (config.hold_out > 0) {
            setPhase("hold_out");
            runPhaseAnimation("hold_out", config.hold_out);
            return config.hold_out;
          } else {
            // Cycle Check
            if (currentCycle >= config.cycles) {
              handleSessionCompletion();
              return 0;
            } else {
              setCurrentCycle((c) => c + 1);
              setPhase("inhale");
              runPhaseAnimation("inhale", config.inhale);
              return config.inhale;
            }
          }
        } else if (phase === "hold_out") {
          if (currentCycle >= config.cycles) {
            handleSessionCompletion();
            return 0;
          } else {
            setCurrentCycle((c) => c + 1);
            setPhase("inhale");
            runPhaseAnimation("inhale", config.inhale);
            return config.inhale;
          }
        }

        return 4;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [
    visible,
    exercise,
    mode,
    phase,
    isPaused,
    isCompleted,
    currentCycle,
    config,
    runPhaseAnimation,
  ]);

  const handleSessionCompletion = () => {
    setIsCompleted(true);
    Vibration.vibrate([0, 100, 50, 100]);

    Animated.spring(checkmarkScale, {
      toValue: 1,
      friction: 5,
      useNativeDriver: true,
    }).start();

    setTimeout(() => {
      onComplete();
    }, 1600);
  };

  const startPracticeMode = () => {
    setMode("practice");
    setPhase("inhale");
    setCountdown(config.inhale);
    setIsPaused(false);
  };

  const togglePause = () => {
    setIsPaused((prev) => !prev);
  };

  if (!exercise) return null;

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={true}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          {/* Top Bar Header */}
          <View style={styles.headerRow}>
            <View style={styles.modeBadge}>
              <MaterialCommunityIcons name="lungs" size={14} color="#00A8E8" />
              <Text style={styles.modeBadgeText}>
                {mode === "preview" ? "CLINICAL BREATHING DEMO" : "RESPIRATORY BIOFEEDBACK"}
              </Text>
            </View>

            <TouchableOpacity onPress={onClose} style={styles.closeBtn} hitSlop={10}>
              <Ionicons name="close" size={24} color="#64748B" />
            </TouchableOpacity>
          </View>

          {/* MODE 1: EDUCATIONAL DEMO PREVIEW */}
          {mode === "preview" && (
            <View style={styles.previewWrap}>
              {/* Demonstration Video Player */}
              <View style={styles.videoBox}>
                <ExerciseVideoPlayer
                  videoUri={exercise.video_url || exercise.illustration_url}
                  fallbackIcon={exercise.icon || "medical-outline"}
                  isPlaying={true}
                />
              </View>

              <Text style={styles.title}>{exercise.title}</Text>
              <Text style={styles.description}>{exercise.description}</Text>

              {/* Cycle Breakdown Pill Badges */}
              <View style={styles.cycleBadgeRow}>
                <View style={styles.badgePill}>
                  <Text style={styles.badgePillText}>{config.inhale}s Inhale</Text>
                </View>
                {config.hold > 0 && (
                  <View style={styles.badgePillWarning}>
                    <Text style={styles.badgePillTextWarning}>{config.hold}s Hold</Text>
                  </View>
                )}
                <View style={styles.badgePillSuccess}>
                  <Text style={styles.badgePillTextSuccess}>{config.exhale}s Exhale</Text>
                </View>
                {config.hold_out > 0 && (
                  <View style={styles.badgePillIndigo}>
                    <Text style={styles.badgePillTextIndigo}>{config.hold_out}s Pause</Text>
                  </View>
                )}
              </View>

              <TouchableOpacity
                style={styles.beginPracticeBtn}
                onPress={startPracticeMode}
                activeOpacity={0.85}
              >
                <Ionicons name="play-circle" size={24} color="#FFFFFF" />
                <Text style={styles.beginPracticeBtnText}>Begin Breathing Flow ({config.cycles} Cycles)</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* MODE 2: ACTIVE BIOFEEDBACK WAVE VISUALIZER */}
          {mode === "practice" && (
            <View style={styles.practiceWrap}>
              {/* Cycle Progress Dots */}
              <View style={styles.cycleProgressRow}>
                {Array.from({ length: config.cycles }).map((_, i) => (
                  <View
                    key={i}
                    style={[styles.cycleDot, i < currentCycle && styles.cycleDotDone]}
                  />
                ))}
                <Text style={styles.cycleLabel}>
                  Cycle {currentCycle} of {config.cycles}
                </Text>
              </View>

              {/* Multi-Ring Dynamic Pulsing Circle Visualizer */}
              {!isCompleted ? (
                <View style={styles.visualizerWrap}>
                  {/* Outer Aura Ring */}
                  <Animated.View
                    style={[
                      styles.outerAuraRing,
                      {
                        transform: [{ scale: outerRingAnim }],
                        borderColor: getPhaseColor(),
                      },
                    ]}
                  />

                  {/* Core Pulsing Diaphragm Ring */}
                  <Animated.View
                    style={[
                      styles.coreDiaphragmRing,
                      {
                        transform: [{ scale: coreRingAnim }],
                        backgroundColor: getPhaseColor(),
                      },
                    ]}
                  >
                    <Text style={styles.countdownVal}>{countdown}</Text>
                    <Text style={styles.secondsLabel}>sec</Text>
                  </Animated.View>
                </View>
              ) : (
                <Animated.View
                  style={[
                    styles.completedBox,
                    { transform: [{ scale: checkmarkScale }] },
                  ]}
                >
                  <Ionicons name="checkmark-circle" size={72} color="#10B981" />
                  <Text style={styles.completedTitle}>Breathing Session Completed!</Text>
                </Animated.View>
              )}

              {/* Phase Cues & Action Controls */}
              {!isCompleted && (
                <View style={styles.controlsWrap}>
                  <Text style={[styles.phaseTitleText, { color: getPhaseColor() }]}>
                    {getPhaseTitle()}
                  </Text>

                  <View style={styles.actionBtnRow}>
                    <TouchableOpacity
                      style={[styles.pauseBtn, isPaused && styles.pauseBtnActive]}
                      onPress={togglePause}
                      activeOpacity={0.85}
                    >
                      <Ionicons
                        name={isPaused ? "play" : "pause"}
                        size={22}
                        color="#FFFFFF"
                      />
                      <Text style={styles.pauseBtnText}>
                        {isPaused ? "Resume Session" : "Pause Session"}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.8)",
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
    elevation: 10,
  },
  headerRow: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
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

  /* Preview Wrap */
  previewWrap: { width: "100%", alignItems: "center", gap: 12 },
  videoBox: { width: "100%", borderRadius: 18, overflow: "hidden", marginBottom: 4 },
  title: { fontSize: 19, fontWeight: "800", color: "#0F172A", textAlign: "center" },
  description: { fontSize: 13, color: "#64748B", textAlign: "center", lineHeight: 18 },

  cycleBadgeRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, justifyContent: "center", marginVertical: 4 },
  badgePill: { backgroundColor: "#F0F9FF", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  badgePillText: { color: "#00A8E8", fontSize: 11, fontWeight: "700" },
  badgePillWarning: { backgroundColor: "#FEF3C7", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  badgePillTextWarning: { color: "#D97706", fontSize: 11, fontWeight: "700" },
  badgePillSuccess: { backgroundColor: "#ECFDF5", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  badgePillTextSuccess: { color: "#059669", fontSize: 11, fontWeight: "700" },
  badgePillIndigo: { backgroundColor: "#EEF2FF", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  badgePillTextIndigo: { color: "#4F46E5", fontSize: 11, fontWeight: "700" },

  beginPracticeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#00A8E8",
    paddingVertical: 14,
    borderRadius: 16,
    width: "100%",
    marginTop: 6,
  },
  beginPracticeBtnText: { color: "#FFFFFF", fontSize: 15, fontWeight: "800" },

  /* Practice Biofeedback Wrap */
  practiceWrap: { width: "100%", alignItems: "center", gap: 16, paddingVertical: 8 },
  cycleProgressRow: { flexDirection: "row", alignItems: "center", gap: 8, justifyContent: "center" },
  cycleDot: { width: 14, height: 14, borderRadius: 7, backgroundColor: "#E2E8F0" },
  cycleDotDone: { backgroundColor: "#10B981" },
  cycleLabel: { fontSize: 13, fontWeight: "700", color: "#64748B", marginLeft: 4 },

  /* Biofeedback Pulsing Ring Visualizer */
  visualizerWrap: {
    width: 210,
    height: 210,
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
    marginVertical: 16,
  },
  outerAuraRing: {
    position: "absolute",
    width: 190,
    height: 190,
    borderRadius: 95,
    borderWidth: 4,
    opacity: 0.45,
  },
  coreDiaphragmRing: {
    width: 140,
    height: 140,
    borderRadius: 70,
    justifyContent: "center",
    alignItems: "center",
    elevation: 8,
  },
  countdownVal: { fontSize: 44, fontWeight: "800", color: "#FFFFFF" },
  secondsLabel: { fontSize: 11, fontWeight: "700", color: "rgba(255, 255, 255, 0.9)", marginTop: -4 },

  completedBox: { alignItems: "center", gap: 12, paddingVertical: 24 },
  completedTitle: { fontSize: 18, fontWeight: "800", color: "#10B981", textAlign: "center" },

  controlsWrap: { width: "100%", alignItems: "center", gap: 12 },
  phaseTitleText: { fontSize: 16, fontWeight: "800", textAlign: "center" },
  actionBtnRow: { flexDirection: "row", gap: 10, justifyContent: "center", width: "100%" },
  pauseBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#00A8E8",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14,
  },
  pauseBtnActive: { backgroundColor: "#F59E0B" },
  pauseBtnText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
});
