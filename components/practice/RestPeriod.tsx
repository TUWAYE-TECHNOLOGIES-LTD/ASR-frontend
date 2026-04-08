import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Vibration,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../constants/colors";
import { spacing } from "../../constants/spacing";
import { typography } from "../../constants/typography";

interface RestPeriodProps {
  visible: boolean;
  nextExerciseTitle: string;
  exerciseNumber: number;
  totalExercises: number;
  onComplete: () => void;
  onSkip: () => void;
}

export default function RestPeriod({
  visible,
  nextExerciseTitle,
  exerciseNumber,
  totalExercises,
  onComplete,
  onSkip,
}: RestPeriodProps) {
  const [timeLeft, setTimeLeft] = useState(5);
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (visible) {
      setTimeLeft(5);

      // Entrance animation
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
        friction: 8,
      }).start();

      // Pulse animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.05,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ]),
      ).start();
    } else {
      scaleAnim.setValue(0);
      pulseAnim.setValue(1);
    }
  }, [visible]);

  useEffect(() => {
    if (!visible) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        const newTime = prev - 1;

        if (newTime <= 0) {
          // Defer callback to avoid setState during render
          setTimeout(() => onComplete(), 0);
          return 0;
        }

        // Haptic feedback each second
        if (newTime <= 3) {
          Vibration.vibrate(50);
        }

        return newTime;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [visible, onComplete]);

  const handleSkipPress = () => {
    Vibration.vibrate(50);
    onSkip();
  };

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
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          {/* Progress Indicator */}
          <View style={styles.progressIndicator}>
            <Text style={styles.progressText}>
              Exercise {exerciseNumber} of {totalExercises}
            </Text>
            <View style={styles.progressDots}>
              {Array.from({ length: totalExercises }).map((_, index) => (
                <View
                  key={index}
                  style={[
                    styles.dot,
                    index < exerciseNumber && styles.dotCompleted,
                    index === exerciseNumber - 1 && styles.dotActive,
                  ]}
                />
              ))}
            </View>
          </View>

          {/* Rest Icon */}
          <Animated.View
            style={[
              styles.iconContainer,
              { transform: [{ scale: pulseAnim }] },
            ]}
          >
            <Ionicons name="cafe-outline" size={64} color={colors.primary} />
          </Animated.View>

          {/* Title */}
          <Text style={styles.title}>Take a breather!</Text>
          <Text style={styles.subtitle}>Get ready for the next exercise</Text>

          {/* Countdown */}
          <View style={styles.countdownContainer}>
            <Text style={styles.countdownNumber}>{timeLeft}</Text>
          </View>

          {/* Next Exercise Preview */}
          <View style={styles.nextExerciseCard}>
            <Text style={styles.nextLabel}>Up Next:</Text>
            <Text style={styles.nextExercise}>{nextExerciseTitle}</Text>
          </View>

          {/* Skip Button */}
          <TouchableOpacity
            onPress={handleSkipPress}
            style={styles.skipButton}
            activeOpacity={0.7}
          >
            <Text style={styles.skipText}>Skip Rest</Text>
            <Ionicons name="arrow-forward" size={20} color={colors.primary} />
          </TouchableOpacity>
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
  progressIndicator: {
    width: "100%",
    alignItems: "center",
    marginBottom: spacing.lg,
  },
  progressText: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  progressDots: {
    flexDirection: "row",
    gap: spacing.xs,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#E2E8F0",
  },
  dotCompleted: {
    backgroundColor: "#10B981",
  },
  dotActive: {
    backgroundColor: colors.primary,
    width: 24,
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.lg,
  },
  title: {
    fontSize: typography.sizes.xxl,
    fontWeight: typography.weights.bold,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: typography.sizes.md,
    color: colors.textSecondary,
    marginBottom: spacing.xl,
  },
  countdownContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#FEF3C7",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xl,
  },
  countdownNumber: {
    fontSize: 48,
    fontWeight: typography.weights.bold,
    color: "#F59E0B",
  },
  nextExerciseCard: {
    width: "100%",
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.lg,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
  },
  nextLabel: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  nextExercise: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    color: colors.text,
  },
  skipButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  skipText: {
    fontSize: typography.sizes.md,
    color: colors.primary,
    fontWeight: typography.weights.semibold,
  },
});
