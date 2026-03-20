import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import ScreenWrapper from "../../../components/layout/ScreenWrapper";
import Button from "../../../components/ui/Button";
import { colors } from "../../../constants/colors";
import { spacing } from "../../../constants/spacing";
import { typography } from "../../../constants/typography";

const MOUTH_EXERCISES = [
  {
    id: 1,
    title: "Lip Stretches",
    description: "Smile wide, then pucker your lips. Repeat 10 times.",
    duration: "30 seconds",
    icon: "happy-outline",
  },
  {
    id: 2,
    title: "Tongue Stretches",
    description:
      "Stick your tongue out and move it side to side. Repeat 10 times.",
    duration: "30 seconds",
    icon: "fitness-outline",
  },
  {
    id: 3,
    title: "Jaw Exercises",
    description: "Open your mouth wide, then close slowly. Repeat 10 times.",
    duration: "30 seconds",
    icon: "body-outline",
  },
  {
    id: 4,
    title: "Cheek Puffs",
    description:
      "Puff out your cheeks with air, hold for 5 seconds. Repeat 5 times.",
    duration: "30 seconds",
    icon: "balloon-outline",
  },
  {
    id: 5,
    title: "Lip Trills",
    description:
      "Blow air through closed lips to make them vibrate. Hold for 10 seconds.",
    duration: "30 seconds",
    icon: "musical-notes-outline",
  },
];

export default function MouthExercisesScreen() {
  const router = useRouter();
  const [completedExercises, setCompletedExercises] = useState<number[]>([]);

  const toggleExercise = (id: number) => {
    if (completedExercises.includes(id)) {
      setCompletedExercises(completedExercises.filter((eid) => eid !== id));
    } else {
      setCompletedExercises([...completedExercises, id]);
    }
  };

  const progress = Math.round(
    (completedExercises.length / MOUTH_EXERCISES.length) * 100,
  );

  return (
    <ScreenWrapper style={styles.screen}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.push("/(app)/exercise" as any)}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={10}
          style={styles.headerIconButton}
        >
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Mouth Exercises</Text>
        <View style={styles.headerRightSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.instructionCard}>
          <Text style={styles.instructionTitle}>
            Strengthen Your Speech Muscles
          </Text>
          <Text style={styles.instructionText}>
            Complete these exercises daily to improve your speech clarity and
            control.
          </Text>
        </View>

        <View style={styles.progressCard}>
          <Text style={styles.progressTitle}>Today's Progress</Text>
          <View style={styles.progressBarContainer}>
            <View style={[styles.progressBar, { width: `${progress}%` }]} />
          </View>
          <Text style={styles.progressText}>
            {completedExercises.length} of {MOUTH_EXERCISES.length} completed (
            {progress}%)
          </Text>
        </View>

        <View style={styles.exercisesList}>
          {MOUTH_EXERCISES.map((exercise) => {
            const isCompleted = completedExercises.includes(exercise.id);
            return (
              <TouchableOpacity
                key={exercise.id}
                style={[
                  styles.exerciseCard,
                  isCompleted && styles.exerciseCardCompleted,
                ]}
                onPress={() => toggleExercise(exercise.id)}
                activeOpacity={0.7}
              >
                <View style={styles.exerciseIconBox}>
                  <Ionicons
                    name={exercise.icon as any}
                    size={28}
                    color={isCompleted ? "#10B981" : colors.primary}
                  />
                </View>
                <View style={styles.exerciseContent}>
                  <Text style={styles.exerciseTitle}>{exercise.title}</Text>
                  <Text style={styles.exerciseDescription}>
                    {exercise.description}
                  </Text>
                  <Text style={styles.exerciseDuration}>
                    ⏱ {exercise.duration}
                  </Text>
                </View>
                <View style={styles.checkboxContainer}>
                  {isCompleted ? (
                    <Ionicons
                      name="checkmark-circle"
                      size={28}
                      color="#10B981"
                    />
                  ) : (
                    <View style={styles.checkboxEmpty} />
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        <Button
          title="Complete Session"
          onPress={() => router.push("/(app)/feedback" as any)}
          style={styles.completeButton}
          disabled={completedExercises.length === 0}
        />
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: "#EAF6FF",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  headerIconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.white,
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.semibold,
    color: colors.text,
  },
  headerRightSpacer: {
    width: 40,
    height: 40,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  instructionCard: {
    backgroundColor: "#E0F2FE",
    borderRadius: 16,
    padding: spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: "#3B82F6",
  },
  instructionTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  instructionText: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  progressCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.lg,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 2,
  },
  progressTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  progressBarContainer: {
    height: 10,
    backgroundColor: "#E2E8F0",
    borderRadius: 5,
    overflow: "hidden",
    marginBottom: spacing.xs,
  },
  progressBar: {
    height: "100%",
    backgroundColor: "#10B981",
    borderRadius: 5,
  },
  progressText: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
  },
  exercisesList: {
    gap: spacing.md,
  },
  exerciseCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 2,
  },
  exerciseCardCompleted: {
    backgroundColor: "#F0FDF4",
    borderWidth: 1,
    borderColor: "#10B981",
  },
  exerciseIconBox: {
    width: 50,
    height: 50,
    borderRadius: 12,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing.md,
  },
  exerciseContent: {
    flex: 1,
  },
  exerciseTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    color: colors.text,
    marginBottom: 4,
  },
  exerciseDescription: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    lineHeight: 18,
    marginBottom: 4,
  },
  exerciseDuration: {
    fontSize: typography.sizes.xs,
    color: colors.primary,
    fontWeight: typography.weights.medium,
  },
  checkboxContainer: {
    marginLeft: spacing.sm,
  },
  checkboxEmpty: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: "#CBD5E1",
  },
  completeButton: {
    marginTop: spacing.sm,
  },
});
