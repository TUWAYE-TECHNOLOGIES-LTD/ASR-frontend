import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ActivityIndicator,
} from "react-native";

import ScreenWrapper from "../../../components/layout/ScreenWrapper";
import Button from "../../../components/ui/Button";
import ExerciseTimerModal from "../../../components/practice/ExerciseTimerModal";
import RestPeriod from "../../../components/practice/RestPeriod";
import SessionSummary from "../../../components/practice/SessionSummary";
import ExerciseIllustration from "../../../components/practice/ExerciseIllustration";

import { colors } from "../../../constants/colors";
import { spacing } from "../../../constants/spacing";
import { typography } from "../../../constants/typography";
import { useLang } from "../../../contexts/LanguageContext";
import { saveSession } from "../../../utils/therapy-sessions";
import { getSupabase } from "../../../lib/supabase";

type PracticeMode = "list" | "individual" | "guided";

export interface PhysicalExercise {
  id: string;
  type: string;
  title: string;
  description: string;
  duration?: string;
  icon: string;
  illustration_url?: string;
  config?: any;
}

export default function MouthExercisesScreen() {
  const router = useRouter();
  const { t, language } = useLang();
  const supabase = getSupabase();

  const [exercises, setExercises] = useState<PhysicalExercise[]>([]);
  const [loading, setLoading] = useState(true);

  const [completedExercises, setCompletedExercises] = useState<string[]>([]);
  const [sessionStartTime, setSessionStartTime] = useState(Date.now());

  // Modal states
  const [practiceMode, setPracticeMode] = useState<PracticeMode>("list");
  const [activeExerciseIndex, setActiveExerciseIndex] = useState<number | null>(
    null,
  );
  const [showRestPeriod, setShowRestPeriod] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [guidedSessionActive, setGuidedSessionActive] = useState(false);

  useEffect(() => {
    async function fetchExercises() {
      try {
        if (!supabase) {
          throw new Error("Supabase not configured");
        }
        
        const { data, error } = await supabase
          .from("physical_exercises")
          .select("*")
          .eq("type", "mouth")
          .eq("language", language === "luganda" ? "LG" : "EN")
          .eq("is_active", true)
          .order("sort_order", { ascending: true });

        if (error) throw error;
        
        if (data && data.length > 0) {
          const mapped = data.map(ex => ({
            id: ex.id,
            type: ex.type,
            title: ex.title,
            description: ex.description,
            duration: ex.config?.duration_seconds ? `${ex.config.duration_seconds} seconds` : "30 seconds",
            icon: ex.icon || "happy-outline",
            illustration_url: ex.illustration_url,
            config: ex.config,
          }));
          setExercises(mapped);
        } else {
          // Fallback to hardcoded if table doesn't exist or is empty
          loadFallback();
        }
      } catch (err) {
        console.error("Failed to fetch mouth exercises:", err);
        loadFallback();
      } finally {
        setLoading(false);
      }
    }

    fetchExercises();
  }, [language]);

  const loadFallback = () => {
    setExercises([
      {
        id: "1",
        type: "mouth",
        title: t("mouth_ex1_title") || "Smile and Pucker",
        description: t("mouth_ex1_desc") || "Smile widely, then pucker your lips.",
        duration: "30 seconds",
        icon: "happy-outline",
      },
      {
        id: "2",
        type: "mouth",
        title: t("mouth_ex2_title") || "Tongue Stretches",
        description: t("mouth_ex2_desc") || "Stick your tongue out as far as possible.",
        duration: "30 seconds",
        icon: "fitness-outline",
      }
    ]);
  };

  // Individual practice mode
  const startIndividualPractice = useCallback((exerciseId: string) => {
    const index = exercises.findIndex((ex) => ex.id === exerciseId);
    setActiveExerciseIndex(index);
    setPracticeMode("individual");
  }, [exercises]);

  // Guided session mode
  const startGuidedSession = useCallback(() => {
    setSessionStartTime(Date.now());
    setCompletedExercises([]);
    setActiveExerciseIndex(0);
    setPracticeMode("guided");
    setGuidedSessionActive(true);
  }, []);

  const finishGuidedSession = useCallback(() => {
    setGuidedSessionActive(false);
    setActiveExerciseIndex(null);
    setPracticeMode("list");
    setShowSummary(true);
  }, []);

  const handleExerciseComplete = useCallback(() => {
    if (activeExerciseIndex === null) return;

    const exerciseId = exercises[activeExerciseIndex].id;

    // Mark as completed
    if (!completedExercises.includes(exerciseId)) {
      setCompletedExercises([...completedExercises, exerciseId]);
    }

    if (practiceMode === "individual") {
      // Individual mode: close modal and return to list
      setActiveExerciseIndex(null);
      setPracticeMode("list");
    } else if (practiceMode === "guided") {
      // Guided mode: move to next exercise or finish
      if (activeExerciseIndex < exercises.length - 1) {
        // Show rest period before next exercise
        setActiveExerciseIndex(null);
        setShowRestPeriod(true);
      } else {
        // All exercises completed
        finishGuidedSession();
      }
    }
  }, [
    activeExerciseIndex,
    completedExercises,
    practiceMode,
    finishGuidedSession,
    exercises,
  ]);

  const handleExerciseSkip = useCallback(() => {
    if (practiceMode === "individual") {
      setActiveExerciseIndex(null);
      setPracticeMode("list");
    } else if (practiceMode === "guided") {
      if (
        activeExerciseIndex !== null &&
        activeExerciseIndex < exercises.length - 1
      ) {
        setActiveExerciseIndex(null);
        setShowRestPeriod(true);
      } else {
        finishGuidedSession();
      }
    }
  }, [activeExerciseIndex, practiceMode, finishGuidedSession, exercises]);

  const handleRestComplete = useCallback(() => {
    setShowRestPeriod(false);
    if (activeExerciseIndex !== null) {
      setActiveExerciseIndex(activeExerciseIndex + 1);
    }
  }, [activeExerciseIndex]);

  const handleRestSkip = useCallback(() => {
    handleRestComplete();
  }, [handleRestComplete]);

  const progress = useMemo(() => {
    if (exercises.length === 0) return 0;
    return Math.round((completedExercises.length / exercises.length) * 100);
  }, [completedExercises.length, exercises.length]);

  const handleSaveAndContinue = useCallback(async () => {
    if (completedExercises.length > 0) {
      const duration = Math.floor((Date.now() - sessionStartTime) / 1000);
      const completedExercisesList = exercises.filter((ex) =>
        completedExercises.includes(ex.id),
      )
        .map((ex) => ex.title)
        .join(", ");

      await saveSession({
        exerciseType: "mouth",
        exerciseName: "Mouth Exercises",
        date: new Date().toISOString(),
        duration,
        score: progress,
        transcription: `Completed: ${completedExercisesList}`,
        completed: true,
      });
    }

    router.push("/(app)/feedback" as any);
  }, [
    completedExercises,
    sessionStartTime,
    progress,
    router,
    exercises,
  ]);

  const handleSummaryClose = useCallback(async () => {
    setShowSummary(false);
    await handleSaveAndContinue();
  }, [handleSaveAndContinue]);

  const handleBack = useCallback(async () => {
    if (completedExercises.length > 0) {
      const duration = Math.floor((Date.now() - sessionStartTime) / 1000);
      const completedExercisesList = exercises.filter((ex) =>
        completedExercises.includes(ex.id),
      )
        .map((ex) => ex.title)
        .join(", ");

      await saveSession({
        exerciseType: "mouth",
        exerciseName: "Mouth Exercises",
        date: new Date().toISOString(),
        duration,
        score: progress,
        transcription: `Completed: ${completedExercisesList}`,
        completed: true,
      });
    }

    router.push("/(app)/exercise" as any);
  }, [
    completedExercises,
    sessionStartTime,
    progress,
    router,
    exercises,
  ]);

  const activeExercise =
    activeExerciseIndex !== null ? exercises[activeExerciseIndex] : null;

  const nextExercise =
    activeExerciseIndex !== null &&
    activeExerciseIndex < exercises.length - 1
      ? exercises[activeExerciseIndex + 1]
      : null;

  const completedExerciseObjects = exercises.filter((ex) =>
    completedExercises.includes(ex.id),
  );

  const totalDuration = Math.floor((Date.now() - sessionStartTime) / 1000);

  return (
    <ScreenWrapper style={styles.screen}>
      {/* Modals */}
      <ExerciseTimerModal
        visible={activeExercise !== null && !showRestPeriod}
        exercise={activeExercise as any}
        onComplete={handleExerciseComplete}
        onSkip={handleExerciseSkip}
        onClose={() => {
          setActiveExerciseIndex(null);
          setPracticeMode("list");
          setGuidedSessionActive(false);
        }}
      />

      <RestPeriod
        visible={showRestPeriod}
        nextExerciseTitle={nextExercise?.title || ""}
        exerciseNumber={(activeExerciseIndex || 0) + 2}
        totalExercises={exercises.length}
        onComplete={handleRestComplete}
        onSkip={handleRestSkip}
      />

      <SessionSummary
        visible={showSummary}
        completedExercises={completedExerciseObjects as any}
        totalExercises={exercises.length}
        totalDuration={totalDuration}
        onClose={handleSummaryClose}
      />
      <View style={styles.header}>
        <TouchableOpacity
          onPress={handleBack}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={10}
          style={styles.headerIconButton}
        >
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("mouth_header")}</Text>
        <View style={styles.headerRightSpacer} />
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

          {/* Instruction Card */}
          <View style={styles.instructionCard}>
            <Text style={styles.instructionTitle}>
              {t("mouth_instruction_title")}
            </Text>
            <Text style={styles.instructionText}>
              {t("mouth_instruction_text")}
            </Text>
          </View>

          {/* Guided Session CTA */}
          <TouchableOpacity
            style={styles.guidedSessionCard}
            onPress={startGuidedSession}
            activeOpacity={0.9}
            disabled={guidedSessionActive}
          >
            <View style={styles.guidedSessionContent}>
              <View style={styles.guidedSessionIconBox}>
                <Ionicons name="play-circle" size={40} color={colors.white} />
              </View>
              <View style={styles.guidedSessionText}>
                <Text style={styles.guidedSessionTitle}>
                  Start Guided Session
                </Text>
                <Text style={styles.guidedSessionSubtitle}>
                  Complete all {exercises.length} exercises • ~{exercises.length * 0.5} min
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={24} color={colors.white} />
            </View>
          </TouchableOpacity>

          {/* Progress Card */}
          <View style={styles.progressCard}>
            <Text style={styles.progressTitle}>{t("mouth_progress_title")}</Text>
            <View style={styles.progressBarContainer}>
              <View style={[styles.progressBar, { width: `${progress}%` }]} />
            </View>
            <Text style={styles.progressText}>
              {completedExercises.length} {t("mouth_progress_of")}{" "}
              {exercises.length} {t("mouth_progress_completed")} ({progress}
              %)
            </Text>
          </View>

          {/* Exercises List */}
          <View style={styles.exercisesList}>
            <Text style={styles.sectionTitle}>Individual Exercises</Text>
            {exercises.map((exercise) => {
              const isCompleted = completedExercises.includes(exercise.id);
              return (
                <View
                  key={exercise.id}
                  style={[
                    styles.exerciseCard,
                    isCompleted && styles.exerciseCardCompleted,
                  ]}
                >
                  <View style={styles.exerciseIllustrationBox}>
                    <ExerciseIllustration 
                      url={exercise.illustration_url} 
                      fallbackIcon={exercise.icon} 
                      style={styles.illustration}
                      isPlaying={false}
                    />
                  </View>
                  <View style={styles.exerciseContent}>
                    <Text style={styles.exerciseTitle}>{exercise.title}</Text>
                    <Text style={styles.exerciseDescription} numberOfLines={2}>
                      {exercise.description}
                    </Text>
                    <Text style={styles.exerciseDuration}>
                      ⏱ {exercise.duration}
                    </Text>
                  </View>
                  {isCompleted ? (
                    <View style={styles.completedBadge}>
                      <Ionicons
                        name="checkmark-circle"
                        size={28}
                        color="#10B981"
                      />
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={styles.startButton}
                      onPress={() => startIndividualPractice(exercise.id)}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="play" size={18} color={colors.white} />
                      <Text style={styles.startButtonText}>Start</Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })}
          </View>

          {/* Complete Session Button */}
          <Button
            title={t("practice_complete_btn")}
            onPress={handleSaveAndContinue}
            style={styles.completeButton}
            disabled={completedExercises.length === 0}
          />
        </ScrollView>
      )}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: "#EAF6FF",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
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
  guidedSessionCard: {
    backgroundColor: colors.primary,
    borderRadius: 20,
    padding: spacing.lg,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 5,
  },
  guidedSessionContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  guidedSessionIconBox: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  guidedSessionText: {
    flex: 1,
  },
  guidedSessionTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.white,
    marginBottom: 4,
  },
  guidedSessionSubtitle: {
    fontSize: typography.sizes.sm,
    color: "rgba(255, 255, 255, 0.9)",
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
  sectionTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    color: colors.text,
    marginBottom: spacing.sm,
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
  exerciseIllustrationBox: {
    width: 60,
    height: 60,
    marginRight: spacing.md,
  },
  illustration: {
    borderRadius: 12,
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
  completedBadge: {
    marginLeft: spacing.sm,
  },
  startButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 20,
    gap: 4,
    marginLeft: spacing.sm,
  },
  startButtonText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.white,
  },
  completeButton: {
    marginTop: spacing.sm,
  },
});
