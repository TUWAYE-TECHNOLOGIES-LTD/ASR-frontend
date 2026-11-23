import { captureAccount } from "../../../services/account-storage";
import { newAttemptId } from '../../../services/practice-attempts.repository';
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { LanguageDropdownModal } from "../../../components/LanguageDropdownModal";
import ExerciseIllustration from "../../../components/practice/ExerciseIllustration";
import ExerciseTimerModal from "../../../components/practice/ExerciseTimerModal";
import RestPeriod from "../../../components/practice/RestPeriod";
import SessionSummary from "../../../components/practice/SessionSummary";

import { useLang } from "../../../contexts/LanguageContext";
import { getSupabase } from "../../../lib/supabase";
import { saveSession } from "../../../utils/therapy-sessions";

type PracticeMode = "list" | "individual" | "guided";

export interface PhysicalExercise {
  id: string;
  type: string;
  title: string;
  description: string;
  duration?: string;
  icon: string;
  illustration_url?: string;
  video_url?: string;
  config?: any;
}

export default function MouthExercisesScreen() {
  const [sessionOwner] = useState(captureAccount);
  const router = useRouter();
  const { t, lang } = useLang();
  const supabase = getSupabase();

  const [exercises, setExercises] = useState<PhysicalExercise[]>([]);
  const [loading, setLoading] = useState(true);

  const [completedExercises, setCompletedExercises] = useState<string[]>([]);
  const [sessionStartTime] = useState(Date.now);
  const [attemptId] = useState(newAttemptId);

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

        const activeLangCode = lang || "EN";

        const { data, error } = await supabase
          .from("physical_exercises")
          .select("*")
          .eq("type", "mouth")
          .eq("language", activeLangCode)
          .eq("is_active", true)
          .order("sort_order", { ascending: true });

        if (error) throw error;

        if (data && data.length > 0) {
          const mapped = data.map((ex) => ({
            id: ex.id,
            type: ex.type,
            title: ex.title,
            description: ex.description,
            duration: ex.config?.duration_seconds
              ? `${ex.config.duration_seconds} seconds`
              : "30 seconds",
            icon: ex.icon || "happy-outline",
            illustration_url: ex.illustration_url,
            video_url: ex.video_url,
            config: ex.config,
          }));
          setExercises(mapped);
        } else {
          loadFallback();
        }
      } catch (err) {
        console.error("Failed to fetch mouth exercises:", err);
        loadFallback();
      } finally {
        setLoading(false);
      }
    }

    function loadFallback() {
      setExercises([
        {
          id: "mouth-1",
          type: "mouth",
          title: t("mouth_ex1_title"),
          description: t("mouth_ex1_desc"),
          duration: "30 seconds",
          icon: "happy-outline",
          illustration_url: undefined,
        },
        {
          id: "mouth-2",
          type: "mouth",
          title: t("mouth_ex2_title"),
          description: t("mouth_ex2_desc"),
          duration: "30 seconds",
          icon: "sync-outline",
          illustration_url: undefined,
        },
        {
          id: "mouth-3",
          type: "mouth",
          title: t("mouth_ex3_title"),
          description: t("mouth_ex3_desc"),
          duration: "30 seconds",
          icon: "swap-horizontal-outline",
          illustration_url: undefined,
        },
        {
          id: "mouth-4",
          type: "mouth",
          title: t("mouth_ex4_title"),
          description: t("mouth_ex4_desc"),
          duration: "30 seconds",
          icon: "contrast-outline",
          illustration_url: undefined,
        },
        {
          id: "mouth-5",
          type: "mouth",
          title: t("mouth_ex5_title"),
          description: t("mouth_ex5_desc"),
          duration: "30 seconds",
          icon: "arrow-up-outline",
          illustration_url: undefined,
        },
      ]);
    }

    fetchExercises();
  }, [lang]);

  const startGuidedSession = useCallback(() => {
    if (exercises.length === 0) return;
    setPracticeMode("guided");
    setGuidedSessionActive(true);
    setActiveExerciseIndex(0);
    setShowRestPeriod(false);
    setShowSummary(false);
  }, [exercises.length]);

  const startIndividualPractice = useCallback(
    (exerciseId: string) => {
      const index = exercises.findIndex((ex) => ex.id === exerciseId);
      if (index !== -1) {
        setPracticeMode("individual");
        setGuidedSessionActive(false);
        setActiveExerciseIndex(index);
        setShowRestPeriod(false);
      }
    },
    [exercises],
  );

  const handleExerciseComplete = useCallback(() => {
    if (activeExerciseIndex === null) return;

    const currentExercise = exercises[activeExerciseIndex];
    if (currentExercise && !completedExercises.includes(currentExercise.id)) {
      setCompletedExercises((prev) => [...prev, currentExercise.id]);
    }

    if (practiceMode === "guided") {
      if (activeExerciseIndex < exercises.length - 1) {
        setShowRestPeriod(true);
      } else {
        setActiveExerciseIndex(null);
        setGuidedSessionActive(false);
        setShowSummary(true);
      }
    } else {
      setActiveExerciseIndex(null);
    }
  }, [activeExerciseIndex, completedExercises, exercises, practiceMode]);

  const handleExerciseSkip = useCallback(() => {
    if (activeExerciseIndex === null) return;

    if (practiceMode === "guided") {
      if (activeExerciseIndex < exercises.length - 1) {
        setShowRestPeriod(true);
      } else {
        setActiveExerciseIndex(null);
        setGuidedSessionActive(false);
        setShowSummary(true);
      }
    } else {
      setActiveExerciseIndex(null);
    }
  }, [activeExerciseIndex, exercises.length, practiceMode]);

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
      const completedExercisesList = exercises
        .filter((ex) => completedExercises.includes(ex.id))
        .map((ex) => ex.title)
        .join(", ");

      await saveSession({
        ownerId: sessionOwner.owner, attemptId, language: lang,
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
    sessionOwner.owner, attemptId, lang,
  ]);

  const handleSummaryClose = useCallback(async () => {
    setShowSummary(false);
    await handleSaveAndContinue();
  }, [handleSaveAndContinue]);

  const handleBack = useCallback(async () => {
    if (completedExercises.length > 0) {
      const duration = Math.floor((Date.now() - sessionStartTime) / 1000);
      const completedExercisesList = exercises
        .filter((ex) => completedExercises.includes(ex.id))
        .map((ex) => ex.title)
        .join(", ");

      await saveSession({
        ownerId: sessionOwner.owner, attemptId, language: lang,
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
    sessionOwner.owner, attemptId, lang,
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
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Exercise Timer & Modals */}
      <ExerciseTimerModal
        visible={activeExercise !== null && !showRestPeriod}
        exercise={activeExercise}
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
        onClose={() => { void handleSummaryClose().catch(() => Alert.alert('Not saved', 'Your activity could not be saved. Please retry.')); }}
      />

      {/* Header Bar */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => { void handleBack().catch(() => Alert.alert('Not saved', 'Your activity could not be saved. Please retry.')); }}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="chevron-back" size={24} color="#64748B" />
        </TouchableOpacity>

        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle}>{t("mouth_header")}</Text>
          <Text style={styles.headerSub}>Articulatory Motor Warm-Up</Text>
        </View>

        <LanguageDropdownModal />
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#00A8E8" />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Hero Clinical Instruction Card */}
          <View style={styles.heroCard}>
            <View style={styles.heroBadge}>
              <MaterialCommunityIcons name="face-recognition" size={14} color="#00A8E8" />
              <Text style={styles.heroBadgeText}>ARTICULATORY MOTOR WARM-UP</Text>
            </View>
            <Text style={styles.heroTitle}>{t("mouth_instruction_title")}</Text>
            <Text style={styles.heroSub}>{t("mouth_instruction_text")}</Text>
          </View>

          {/* Guided Session CTA Banner */}
          <TouchableOpacity
            style={styles.guidedCard}
            onPress={startGuidedSession}
            activeOpacity={0.85}
            disabled={guidedSessionActive}
          >
            <View style={styles.guidedIconBox}>
              <Ionicons name="play-circle" size={36} color="#FFFFFF" />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.guidedTitle}>Start Full Guided Warm-up</Text>
              <Text style={styles.guidedSub}>
                Complete all {exercises.length} oral-motor drills sequentially (~{Math.ceil(exercises.length * 0.5)} min)
              </Text>
            </View>

            <Ionicons name="chevron-forward" size={22} color="#FFFFFF" />
          </TouchableOpacity>

          {/* Progress Card */}
          <View style={styles.progressCard}>
            <View style={styles.progressHeaderRow}>
              <Text style={styles.progressTitle}>{t("mouth_progress_title")}</Text>
              <Text style={styles.progressPct}>{progress}%</Text>
            </View>

            <View style={styles.progressBarContainer}>
              <View style={[styles.progressBar, { width: `${progress}%` }]} />
            </View>

            <Text style={styles.progressSubText}>
              {completedExercises.length} of {exercises.length} oral drills completed today
            </Text>
          </View>

          {/* Individual Exercises List */}
          <View style={styles.exercisesSection}>
            <Text style={styles.sectionTitle}>Individual Oral Drills</Text>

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

                  <View style={{ flex: 1 }}>
                    <Text style={styles.exerciseTitle}>{exercise.title}</Text>
                    <Text style={styles.exerciseDescription} numberOfLines={2}>
                      {exercise.description}
                    </Text>
                    <View style={styles.durationBadge}>
                      <Ionicons name="time-outline" size={12} color="#00A8E8" />
                      <Text style={styles.durationText}>{exercise.duration}</Text>
                    </View>
                  </View>

                  {isCompleted ? (
                    <View style={styles.completedBadge}>
                      <Ionicons name="checkmark-circle" size={28} color="#10B981" />
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={styles.startSingleBtn}
                      onPress={() => startIndividualPractice(exercise.id)}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="play" size={16} color="#FFFFFF" />
                      <Text style={styles.startSingleBtnText}>Start</Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })}
          </View>

          {/* Complete Session Button */}
          {completedExercises.length > 0 && (
            <TouchableOpacity
              style={styles.completeBtn}
              onPress={() => { void handleSaveAndContinue().catch(() => Alert.alert('Not saved', 'Your activity could not be saved. Please retry.')); }}
              activeOpacity={0.85}
            >
              <Text style={styles.completeBtnText}>{t("practice_complete_btn")}</Text>
            </TouchableOpacity>
          )}

          <View style={{ height: 40 }} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },

  /* Header */
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  backBtn: { padding: 4 },
  headerTitleWrap: { alignItems: "center" },
  headerTitle: { fontSize: 18, fontWeight: "800", color: "#0F172A" },
  headerSub: { fontSize: 11, fontWeight: "600", color: "#64748B" },
  scrollContent: { padding: 20, gap: 18, width: '100%', maxWidth: 800, alignSelf: 'center' },

  /* Hero Card */
  heroCard: {
    backgroundColor: "#0F172A",
    borderRadius: 24,
    padding: 22,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  heroBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(0, 168, 232, 0.15)",
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 10,
  },
  heroBadgeText: { fontSize: 10, fontWeight: "800", color: "#00A8E8", letterSpacing: 0.5 },
  heroTitle: { fontSize: 20, fontWeight: "800", color: "#FFFFFF" },
  heroSub: { fontSize: 13, color: "#94A3B8", marginTop: 4, lineHeight: 18 },

  /* Guided Session Banner */
  guidedCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#00A8E8",
    borderRadius: 20,
    padding: 18,
    gap: 14,
    shadowColor: "#00A8E8",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  guidedIconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  guidedTitle: { fontSize: 16, fontWeight: "800", color: "#FFFFFF" },
  guidedSub: { fontSize: 12, color: "rgba(255, 255, 255, 0.9)", marginTop: 2 },

  /* Progress Card */
  progressCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  progressHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  progressTitle: { fontSize: 15, fontWeight: "800", color: "#0F172A" },
  progressPct: { fontSize: 15, fontWeight: "800", color: "#10B981" },
  progressBarContainer: {
    height: 8,
    backgroundColor: "#F1F5F9",
    borderRadius: 4,
    overflow: "hidden",
    marginBottom: 8,
  },
  progressBar: {
    height: "100%",
    backgroundColor: "#10B981",
    borderRadius: 4,
  },
  progressSubText: { fontSize: 12, color: "#64748B", fontWeight: "600" },

  /* Exercises Section */
  exercisesSection: { gap: 12 },
  sectionTitle: { fontSize: 17, fontWeight: "800", color: "#0F172A" },
  exerciseCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 14,
  },
  exerciseCardCompleted: {
    backgroundColor: "#ECFDF5",
    borderColor: "#A7F3D0",
  },
  exerciseIllustrationBox: {
    width: 58,
    height: 58,
    borderRadius: 14,
    overflow: "hidden",
  },
  illustration: { width: "100%", height: "100%" },
  exerciseTitle: { fontSize: 15, fontWeight: "800", color: "#0F172A" },
  exerciseDescription: { fontSize: 12, color: "#64748B", marginTop: 2, lineHeight: 16 },
  durationBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 6,
    backgroundColor: "#F0F9FF",
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  durationText: { fontSize: 11, fontWeight: "700", color: "#00A8E8" },
  completedBadge: { padding: 4 },
  startSingleBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#00A8E8",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
  },
  startSingleBtnText: { fontSize: 13, fontWeight: "700", color: "#FFFFFF" },

  /* Complete Button */
  completeBtn: {
    backgroundColor: "#10B981",
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: "center",
    marginTop: 6,
  },
  completeBtnText: { fontSize: 16, fontWeight: "800", color: "#FFFFFF" },
});
