import React, { useEffect, useRef } from "react";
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

interface Exercise {
  id: number;
  title: string;
  description: string;
  duration: string;
  icon: string;
}

interface SessionSummaryProps {
  visible: boolean;
  completedExercises: Exercise[];
  totalExercises: number;
  totalDuration: number;
  onClose: () => void;
}

export default function SessionSummary({
  visible,
  completedExercises,
  totalExercises,
  totalDuration,
  onClose,
}: SessionSummaryProps) {
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const confettiAnim = useRef(new Animated.Value(0)).current;
  const listAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Vibration.vibrate([0, 100, 50, 100, 50, 200]);

      // Entrance animation sequence
      Animated.sequence([
        Animated.spring(scaleAnim, {
          toValue: 1,
          useNativeDriver: true,
          friction: 6,
        }),
        Animated.parallel([
          Animated.spring(confettiAnim, {
            toValue: 1,
            useNativeDriver: true,
          }),
          Animated.spring(listAnim, {
            toValue: 1,
            useNativeDriver: true,
            delay: 300,
          }),
        ]),
      ]).start();
    } else {
      scaleAnim.setValue(0);
      confettiAnim.setValue(0);
      listAnim.setValue(0);
    }
  }, [visible]);

  const handleClose = () => {
    Vibration.vibrate(50);
    onClose();
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  const completionRate = Math.round(
    (completedExercises.length / totalExercises) * 100,
  );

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
          {/* Confetti/Trophy Icon */}
          <Animated.View
            style={[
              styles.trophyContainer,
              {
                opacity: confettiAnim,
                transform: [
                  {
                    translateY: confettiAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-50, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <View style={styles.trophyCircle}>
              <Ionicons name="trophy" size={64} color="#F59E0B" />
            </View>
          </Animated.View>

          {/* Success Message */}
          <Text style={styles.title}>Session Complete! 🎉</Text>
          <Text style={styles.subtitle}>
            You&apos;ve completed your mouth exercises
          </Text>

          {/* Stats Cards */}
          <View style={styles.statsContainer}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{completedExercises.length}</Text>
              <Text style={styles.statLabel}>Exercises</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>
                {formatDuration(totalDuration)}
              </Text>
              <Text style={styles.statLabel}>Duration</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{completionRate}%</Text>
              <Text style={styles.statLabel}>Completion</Text>
            </View>
          </View>

          {/* Completed Exercises List */}
          <Animated.View
            style={[
              styles.exercisesList,
              {
                opacity: listAnim,
                transform: [
                  {
                    translateY: listAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [20, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <Text style={styles.listTitle}>Completed Exercises:</Text>
            {completedExercises.map((exercise, index) => (
              <View key={exercise.id} style={styles.exerciseItem}>
                <View style={styles.checkCircle}>
                  <Ionicons name="checkmark" size={16} color={colors.white} />
                </View>
                <Ionicons
                  name={exercise.icon as any}
                  size={24}
                  color={colors.primary}
                  style={styles.exerciseIcon}
                />
                <Text style={styles.exerciseTitle}>{exercise.title}</Text>
              </View>
            ))}
          </Animated.View>

          {/* Action Buttons */}
          <TouchableOpacity
            onPress={handleClose}
            style={styles.doneButton}
            activeOpacity={0.8}
          >
            <Text style={styles.doneButtonText}>View Progress</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleClose}
            style={styles.secondaryButton}
            activeOpacity={0.7}
          >
            <Text style={styles.secondaryButtonText}>Back to Exercises</Text>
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
  trophyContainer: {
    marginBottom: spacing.lg,
  },
  trophyCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: "#FEF3C7",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: typography.sizes.xxl,
    fontWeight: typography.weights.bold,
    color: colors.text,
    marginBottom: spacing.xs,
    textAlign: "center",
  },
  subtitle: {
    fontSize: typography.sizes.md,
    color: colors.textSecondary,
    marginBottom: spacing.xl,
    textAlign: "center",
  },
  statsContainer: {
    flexDirection: "row",
    gap: spacing.md,
    marginBottom: spacing.xl,
    width: "100%",
  },
  statCard: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    padding: spacing.md,
    alignItems: "center",
  },
  statValue: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: colors.primary,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
  },
  exercisesList: {
    width: "100%",
    backgroundColor: "#F8FAFC",
    borderRadius: 16,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  listTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  exerciseItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#10B981",
    alignItems: "center",
    justifyContent: "center",
  },
  exerciseIcon: {
    marginLeft: spacing.xs,
  },
  exerciseTitle: {
    flex: 1,
    fontSize: typography.sizes.sm,
    color: colors.text,
  },
  doneButton: {
    width: "100%",
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: spacing.md,
    alignItems: "center",
    marginBottom: spacing.sm,
  },
  doneButtonText: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    color: colors.white,
  },
  secondaryButton: {
    width: "100%",
    paddingVertical: spacing.sm,
    alignItems: "center",
  },
  secondaryButtonText: {
    fontSize: typography.sizes.md,
    color: colors.textSecondary,
  },
});
