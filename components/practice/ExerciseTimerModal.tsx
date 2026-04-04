import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Vibration,
} from "react-native";
import { colors } from "../../constants/colors";
import { spacing } from "../../constants/spacing";
import { typography } from "../../constants/typography";

interface Exercise {
  id: number;
  title: string;
  description: string;
  duration: string;
  icon: string;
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
  const [timeLeft, setTimeLeft] = useState(30);
  const [isPaused, setIsPaused] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);

  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const checkmarkScale = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(1)).current;

  const handleComplete = useCallback(() => {
    setIsCompleted(true);
    Vibration.vibrate([0, 100, 50, 100]);

    // Completion animation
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

    // Auto-close after 1.5 seconds
    setTimeout(() => {
      onComplete();
    }, 1500);
  }, [onComplete, checkmarkScale]);

  useEffect(() => {
    if (visible && exercise) {
      // Reset state
      setTimeLeft(30);
      setIsPaused(false);
      setIsCompleted(false);
      progressAnim.setValue(1);
      checkmarkScale.setValue(0);

      // Entrance animation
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

  useEffect(() => {
    if (!visible || !exercise || isPaused || isCompleted) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        const newTime = prev - 1;

        // Update progress animation
        progressAnim.setValue(newTime / 30);

        if (newTime <= 0) {
          // Defer callback to avoid setState during render
          setTimeout(() => handleComplete(), 0);
          return 0;
        }

        // Haptic feedback at 3, 2, 1
        if (newTime <= 3) {
          Vibration.vibrate(100);
        }

        return newTime;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [visible, exercise, isPaused, isCompleted, handleComplete]);

  const togglePause = () => {
    setIsPaused((prev) => !prev);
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

  const progress = timeLeft / 30;
  const circumference = 2 * Math.PI * 120;
  const strokeDashoffset = circumference * (1 - progress);

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={true}
      statusBarTranslucent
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
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity
              onPress={handleClosePress}
              style={styles.closeButton}
              hitSlop={10}
            >
              <Ionicons name="close" size={28} color={colors.text} />
            </TouchableOpacity>
          </View>

          {/* Exercise Info */}
          <View style={styles.exerciseInfo}>
            <View style={styles.iconContainer}>
              <Ionicons
                name={exercise.icon as any}
                size={48}
                color={colors.primary}
              />
            </View>
            <Text style={styles.title}>{exercise.title}</Text>
            <Text style={styles.description}>{exercise.description}</Text>
          </View>

          {/* Timer Circle */}
          {!isCompleted ? (
            <View style={styles.timerContainer}>
              <View style={styles.circleContainer}>
                {/* Background circle */}
                <View style={styles.circleBackground} />

                {/* Progress circle - simplified */}
                <View
                  style={[
                    styles.circleProgress,
                    {
                      transform: [{ scale: progress }],
                    },
                  ]}
                />

                {/* Time display */}
                <View style={styles.timeDisplay}>
                  <Text style={styles.timeText}>{timeLeft}</Text>
                  <Text style={styles.timeLabel}>seconds</Text>
                </View>
              </View>

              {/* Pause/Resume Button */}
              <TouchableOpacity
                onPress={togglePause}
                style={styles.pauseButton}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={isPaused ? "play" : "pause"}
                  size={32}
                  color={colors.white}
                />
                <Text style={styles.pauseText}>
                  {isPaused ? "Resume" : "Pause"}
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <Animated.View
              style={[
                styles.completionContainer,
                { transform: [{ scale: checkmarkScale }] },
              ]}
            >
              <View style={styles.checkmarkCircle}>
                <Ionicons name="checkmark" size={80} color={colors.white} />
              </View>
              <Text style={styles.completionText}>Great Job!</Text>
            </Animated.View>
          )}

          {/* Skip Button */}
          {!isCompleted && (
            <TouchableOpacity
              onPress={handleSkipPress}
              style={styles.skipButton}
              activeOpacity={0.7}
            >
              <Text style={styles.skipText}>Skip Exercise</Text>
            </TouchableOpacity>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.85)",
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.lg,
  },
  container: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: colors.white,
    borderRadius: 24,
    padding: spacing.xl,
    alignItems: "center",
  },
  header: {
    width: "100%",
    alignItems: "flex-end",
    marginBottom: spacing.md,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  exerciseInfo: {
    alignItems: "center",
    marginBottom: spacing.xl,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
  },
  title: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: colors.text,
    textAlign: "center",
    marginBottom: spacing.xs,
  },
  description: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },
  timerContainer: {
    alignItems: "center",
    marginBottom: spacing.xl,
  },
  circleContainer: {
    width: 260,
    height: 260,
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
    marginBottom: spacing.lg,
  },
  circleBackground: {
    position: "absolute",
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: "#F1F5F9",
  },
  circleProgress: {
    position: "absolute",
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: colors.primary,
    opacity: 0.2,
  },
  timeDisplay: {
    alignItems: "center",
    zIndex: 10,
  },
  timeText: {
    fontSize: 72,
    fontWeight: typography.weights.bold,
    color: colors.primary,
  },
  timeLabel: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    marginTop: -8,
  },
  pauseButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: 30,
    gap: spacing.sm,
  },
  pauseText: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    color: colors.white,
  },
  completionContainer: {
    alignItems: "center",
    marginVertical: spacing.xxl,
  },
  checkmarkCircle: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: "#10B981",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.lg,
  },
  completionText: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: "#10B981",
  },
  skipButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  skipText: {
    fontSize: typography.sizes.md,
    color: colors.textSecondary,
    textAlign: "center",
  },
});
