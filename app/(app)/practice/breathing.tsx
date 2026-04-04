import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import ScreenWrapper from "../../../components/layout/ScreenWrapper";
import RestPeriod from "../../../components/practice/RestPeriod";
import SessionSummary from "../../../components/practice/SessionSummary";
import Button from "../../../components/ui/Button";
import { colors } from "../../../constants/colors";
import { spacing } from "../../../constants/spacing";
import { typography } from "../../../constants/typography";
import { useLang } from "../../../contexts/LanguageContext";
import { saveSession } from "../../../utils/therapy-sessions";

type PracticeMode = "list" | "individual" | "guided";
type BreathingTechnique = "box" | "478" | "deep";

interface BreathingExercise {
  id: BreathingTechnique;
  name: string;
  description: string;
  phases: Array<{
    type: "inhale" | "hold" | "exhale";
    duration: number;
    label: string;
  }>;
  rounds: number;
  benefits: string[];
  difficulty: "easy" | "medium" | "hard";
}

const BREATHING_LIBRARY: BreathingExercise[] = [
  {
    id: "box",
    name: "Box Breathing",
    description: "Equal counts: Inhale 4, Hold 4, Exhale 4, Hold 4",
    phases: [
      { type: "inhale", duration: 4, label: "Inhale" },
      { type: "hold", duration: 4, label: "Hold" },
      { type: "exhale", duration: 4, label: "Exhale" },
      { type: "hold", duration: 4, label: "Hold" },
    ],
    rounds: 5,
    benefits: ["Reduces stress", "Improves focus", "Calms anxiety"],
    difficulty: "easy",
  },
  {
    id: "478",
    name: "4-7-8 Breathing",
    description: "Inhale 4, Hold 7, Exhale 8 - promotes deep relaxation",
    phases: [
      { type: "inhale", duration: 4, label: "Inhale" },
      { type: "hold", duration: 7, label: "Hold" },
      { type: "exhale", duration: 8, label: "Exhale" },
    ],
    rounds: 4,
    benefits: ["Deep relaxation", "Better sleep", "Anxiety relief"],
    difficulty: "medium",
  },
  {
    id: "deep",
    name: "Deep Breathing",
    description: "Slow, deep breaths: Inhale 5, Hold 2, Exhale 5",
    phases: [
      { type: "inhale", duration: 5, label: "Inhale" },
      { type: "hold", duration: 2, label: "Hold" },
      { type: "exhale", duration: 5, label: "Exhale" },
    ],
    rounds: 8,
    benefits: ["Oxygenation", "Body relaxation", "Improved speech clarity"],
    difficulty: "easy",
  },
];

export default function BreathingExerciseScreen() {
  const router = useRouter();
  const { t } = useLang();

  // Practice state
  const [practiceMode, setPracticeMode] = useState<PracticeMode>("list");
  const [activeExerciseId, setActiveExerciseId] =
    useState<BreathingTechnique | null>(null);
  const [completedExercises, setCompletedExercises] = useState<
    BreathingTechnique[]
  >([]);
  const [showRestPeriod, setShowRestPeriod] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [guidedSessionActive, setGuidedSessionActive] = useState(false);
  const [guidedIndex, setGuidedIndex] = useState(0);
  const [sessionStartTime, setSessionStartTime] = useState(Date.now());

  // Exercise state
  const [isActive, setIsActive] = useState(false);
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [roundCount, setRoundCount] = useState(0);
  const [countdown, setCountdown] = useState(0);
  const [scaleAnim] = useState(new Animated.Value(1));

  const activeExercise = useMemo(
    () => BREATHING_LIBRARY.find((e) => e.id === activeExerciseId),
    [activeExerciseId],
  );

  const currentPhase = useMemo(
    () => activeExercise?.phases[phaseIndex % activeExercise.phases.length],
    [activeExercise, phaseIndex],
  );

  // Main breathing loop
  useEffect(() => {
    if (!isActive || !currentPhase) return;

    if (countdown === 0) {
      setCountdown(currentPhase.duration);
    }

    const timer = setTimeout(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          // Move to next phase
          if (
            phaseIndex + 1 >=
            activeExercise!.phases.length * (roundCount + 1)
          ) {
            // Check if we've completed all rounds
            if (roundCount + 1 >= activeExercise!.rounds) {
              handleExerciseComplete();
              return 0;
            }
            // Move to next round
            setRoundCount(roundCount + 1);
            setPhaseIndex(0);
            return 0;
          }
          // Move to next phase
          setPhaseIndex(phaseIndex + 1);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearTimeout(timer);
  }, [
    isActive,
    countdown,
    phaseIndex,
    roundCount,
    currentPhase,
    activeExercise,
  ]);

  // Animation effect
  useEffect(() => {
    if (!currentPhase) return;

    if (currentPhase.type === "inhale") {
      Animated.timing(scaleAnim, {
        toValue: 1.4,
        duration: currentPhase.duration * 1000,
        useNativeDriver: true,
      }).start();
    } else if (currentPhase.type === "exhale") {
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: currentPhase.duration * 1000,
        useNativeDriver: true,
      }).start();
    }
  }, [currentPhase, scaleAnim]);

  const startIndividualPractice = useCallback(
    (exerciseId: BreathingTechnique) => {
      setActiveExerciseId(exerciseId);
      setPracticeMode("individual");
      setIsActive(true);
      setPhaseIndex(0);
      setRoundCount(0);
      setCountdown(0);
      setSessionStartTime(Date.now());
    },
    [],
  );

  const startGuidedSession = useCallback(() => {
    setGuidedSessionActive(true);
    setPracticeMode("individual");
    setGuidedIndex(0);
    setActiveExerciseId(BREATHING_LIBRARY[0].id);
    setIsActive(true);
    setPhaseIndex(0);
    setRoundCount(0);
    setCountdown(0);
    setSessionStartTime(Date.now());
  }, []);

  const handleExerciseComplete = useCallback(async () => {
    setIsActive(false);

    if (guidedSessionActive) {
      if (activeExerciseId && !completedExercises.includes(activeExerciseId)) {
        const updatedCompleted = [...completedExercises, activeExerciseId];
        setCompletedExercises(updatedCompleted);

        if (updatedCompleted.length < BREATHING_LIBRARY.length) {
          setShowRestPeriod(true);
          setGuidedIndex(updatedCompleted.length);
        } else {
          setShowSummary(true);
        }
      }
    } else if (
      activeExerciseId &&
      !completedExercises.includes(activeExerciseId)
    ) {
      setCompletedExercises([...completedExercises, activeExerciseId]);
      setPracticeMode("list");
      setActiveExerciseId(null);
    }
  }, [activeExerciseId, completedExercises, guidedSessionActive]);

  const handleRestComplete = useCallback(() => {
    setShowRestPeriod(false);

    if (guidedIndex < BREATHING_LIBRARY.length) {
      const nextExercise = BREATHING_LIBRARY[guidedIndex];
      setActiveExerciseId(nextExercise.id);
      setPhaseIndex(0);
      setRoundCount(0);
      setCountdown(0);
      setIsActive(true);
      setSessionStartTime(Date.now());
    }
  }, [guidedIndex]);

  const handleSummaryClose = useCallback(async () => {
    setShowSummary(false);
    setGuidedSessionActive(false);
    setPracticeMode("list");
    setActiveExerciseId(null);
    setCompletedExercises([]);

    // Save session
    const duration = Math.floor((Date.now() - sessionStartTime) / 1000);
    const score = Math.min(100, Math.round(completedExercises.length * 33));

    await saveSession({
      exerciseType: "breathing",
      exerciseName: "Breathing Session",
      date: new Date().toISOString(),
      duration,
      score,
      transcription: completedExercises
        .map((id) => BREATHING_LIBRARY.find((e) => e.id === id)?.name)
        .join(", "),
      completed: true,
    });
  }, [sessionStartTime, completedExercises]);

  const handleBack = useCallback(async () => {
    if (completedExercises.length > 0) {
      const duration = Math.floor((Date.now() - sessionStartTime) / 1000);
      const score = Math.min(100, Math.round(completedExercises.length * 33));

      await saveSession({
        exerciseType: "breathing",
        exerciseName: "Breathing Session",
        date: new Date().toISOString(),
        duration,
        score,
        transcription: completedExercises
          .map((id) => BREATHING_LIBRARY.find((e) => e.id === id)?.name)
          .join(", "),
        completed: true,
      });
    }

    router.push("/(app)/exercise" as any);
  }, [completedExercises, sessionStartTime, router]);

  const nextExercise = useMemo(() => {
    return BREATHING_LIBRARY[guidedIndex];
  }, [guidedIndex]);

  const completedExerciseObjects = useMemo(() => {
    return completedExercises.map((id) => {
      const exercise = BREATHING_LIBRARY.find((e) => e.id === id);
      return {
        id: exercise?.id || "",
        title: exercise?.name || "",
        description: `${exercise?.rounds || 0} rounds`,
        duration: 0,
        icon: "heart" as any,
        score: 100,
      };
    });
  }, [completedExercises]);

  return (
    <ScreenWrapper style={styles.screen}>
      {/* INDIVIDUAL PRACTICE OVERLAY */}
      {practiceMode === "individual" && activeExercise && (
        <View style={styles.practiceOverlay}>
          <View style={styles.practiceContainer}>
            {/* Header */}
            <View style={styles.practiceHeader}>
              <TouchableOpacity
                onPress={() => {
                  setIsActive(false);
                  setPracticeMode("list");
                  setActiveExerciseId(null);
                  if (!guidedSessionActive) {
                    setCompletedExercises([]);
                  }
                }}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={28} color={colors.text} />
              </TouchableOpacity>
            </View>

            {/* Exercise Title */}
            <Text style={styles.exerciseTitleLarge}>{activeExercise.name}</Text>
            <Text style={styles.exerciseSubtitle}>
              Round {roundCount + 1} of {activeExercise.rounds}
            </Text>

            {/* Breathing Animation Circle */}
            <View style={styles.breathingAnimationContainer}>
              <Animated.View
                style={[
                  styles.breathingCircle,
                  {
                    transform: [{ scale: scaleAnim }],
                    backgroundColor:
                      currentPhase?.type === "inhale"
                        ? "#10B981"
                        : currentPhase?.type === "hold"
                          ? "#F59E0B"
                          : "#3B82F6",
                  },
                ]}
              >
                <Text style={styles.phaseLabel}>
                  {currentPhase?.label || ""}
                </Text>
                <Text style={styles.countdownLarge}>{countdown}</Text>
              </Animated.View>
            </View>

            {/* Phase Progression Indicator */}
            <View style={styles.phaseIndicator}>
              {activeExercise.phases.map((phase, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.phaseDot,
                    idx === phaseIndex % activeExercise.phases.length &&
                      styles.phaseDotActive,
                  ]}
                >
                  <Text style={styles.phaseDotText}>{phase.duration}s</Text>
                </View>
              ))}
            </View>

            {/* Play/Pause Button */}
            <View style={styles.playPauseContainer}>
              <TouchableOpacity
                style={styles.playPauseButton}
                onPress={() => setIsActive(!isActive)}
              >
                <Ionicons
                  name={isActive ? "pause" : "play"}
                  size={32}
                  color={colors.white}
                />
              </TouchableOpacity>
            </View>

            {/* Tips Card */}
            <View style={styles.tipsCardBreathing}>
              <Ionicons
                name="bulb"
                size={20}
                color={colors.primary}
                style={styles.tipsIcon}
              />
              <Text style={styles.tipsTextBreathing}>
                Take slow, deep breaths. Relax your shoulders.
              </Text>
            </View>
          </View>
        </View>
      )}

      <RestPeriod
        visible={showRestPeriod}
        nextExerciseTitle={nextExercise ? nextExercise.name : ""}
        exerciseNumber={guidedIndex + 1}
        totalExercises={BREATHING_LIBRARY.length}
        onComplete={handleRestComplete}
        onSkip={handleRestComplete}
      />

      <SessionSummary
        visible={showSummary}
        completedExercises={completedExerciseObjects}
        onClose={handleSummaryClose}
      />

      {/* LIST VIEW */}
      {practiceMode === "list" && (
        <>
          <View style={styles.header}>
            <TouchableOpacity
              onPress={handleBack}
              style={styles.headerIconButton}
            >
              <Ionicons name="chevron-back" size={24} color={colors.text} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Breathing Exercises</Text>
            <View style={styles.headerRightSpacer} />
          </View>

          <ScrollView
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            {/* Instruction Card */}
            <View style={styles.instructionCard}>
              <Text style={styles.instructionTitle}>
                🫁 Controlled Breathing Practice
              </Text>
              <Text style={styles.instructionText}>
                Breathing exercises improve speech clarity, reduce anxiety, and
                enhance your vocal performance.
              </Text>
            </View>

            {/* Guided Session CTA */}
            {!guidedSessionActive && (
              <TouchableOpacity
                style={styles.guidedSessionCard}
                onPress={startGuidedSession}
              >
                <View style={styles.guidedSessionContent}>
                  <View style={styles.guidedSessionIconBox}>
                    <Ionicons name="star" size={28} color={colors.white} />
                  </View>
                  <View style={styles.guidedSessionText}>
                    <Text style={styles.guidedSessionTitle}>
                      Start Guided Session
                    </Text>
                    <Text style={styles.guidedSessionSubtitle}>
                      All {BREATHING_LIBRARY.length} techniques with progress
                      tracking
                    </Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={24}
                    color={colors.white}
                  />
                </View>
              </TouchableOpacity>
            )}

            {/* Progress Card */}
            {completedExercises.length > 0 && (
              <View style={styles.progressCard}>
                <Text style={styles.progressTitle}>Session Progress</Text>
                <View style={styles.progressBarContainer}>
                  <View
                    style={[
                      styles.progressBar,
                      {
                        width: `${(completedExercises.length / BREATHING_LIBRARY.length) * 100}%`,
                      },
                    ]}
                  />
                </View>
                <Text style={styles.progressText}>
                  {completedExercises.length} of {BREATHING_LIBRARY.length}{" "}
                  techniques completed
                </Text>
              </View>
            )}

            {/* Exercise Cards */}
            <Text style={styles.sectionTitle}>
              Select a Breathing Technique
            </Text>
            <View style={styles.exercisesList}>
              {BREATHING_LIBRARY.map((exercise) => {
                const isCompleted = completedExercises.includes(exercise.id);

                return (
                  <TouchableOpacity
                    key={exercise.id}
                    style={[
                      styles.exerciseCard,
                      isCompleted && styles.exerciseCardCompleted,
                    ]}
                    onPress={() => startIndividualPractice(exercise.id)}
                  >
                    <View style={styles.exerciseCardLeft}>
                      <View style={styles.exerciseCardIconBox}>
                        <Ionicons
                          name="heart"
                          size={24}
                          color={colors.primary}
                        />
                      </View>
                      <View style={styles.exerciseCardContent}>
                        <Text style={styles.exerciseCardTitle}>
                          {exercise.name}
                        </Text>
                        <Text style={styles.exerciseCardDescription}>
                          {exercise.rounds} rounds •{" "}
                          {exercise.phases.reduce(
                            (sum, p) => sum + p.duration,
                            0,
                          ) * exercise.rounds}
                          s total
                        </Text>
                        <View style={styles.benefitsRow}>
                          {exercise.benefits.slice(0, 2).map((benefit, idx) => (
                            <Text
                              key={idx}
                              style={styles.benefitBadge}
                              numberOfLines={1}
                            >
                              ✓ {benefit}
                            </Text>
                          ))}
                        </View>
                      </View>
                    </View>
                    {isCompleted ? (
                      <Ionicons
                        name="checkmark-circle"
                        size={28}
                        color="#10B981"
                        style={styles.completedBadge}
                      />
                    ) : (
                      <View style={styles.startButton}>
                        <Text style={styles.startButtonText}>Start</Text>
                        <Ionicons
                          name="chevron-forward"
                          size={16}
                          color={colors.white}
                        />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Benefits Section */}
            <View style={styles.benefitsSection}>
              <Text style={styles.benefitsSectionTitle}>Benefits</Text>
              <View style={styles.benefitsGrid}>
                {[
                  {
                    icon: "leaf",
                    title: "Stress Relief",
                    desc: "Calm anxiety",
                  },
                  { icon: "focus", title: "Focus", desc: "Improve clarity" },
                  {
                    icon: "volume-high",
                    title: "Voice Control",
                    desc: "Better delivery",
                  },
                  {
                    icon: "trending-up",
                    title: "Endurance",
                    desc: "Build stamina",
                  },
                ].map((benefit, idx) => (
                  <View key={idx} style={styles.benefitCard}>
                    <Ionicons
                      name={benefit.icon as any}
                      size={24}
                      color={colors.primary}
                    />
                    <Text style={styles.benefitTitle}>{benefit.title}</Text>
                    <Text style={styles.benefitDesc}>{benefit.desc}</Text>
                  </View>
                ))}
              </View>
            </View>
          </ScrollView>
        </>
      )}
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
    backgroundColor: "#F0FDF4",
    borderRadius: 16,
    padding: spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: "#10B981",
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
    justifyContent: "space-between",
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
  exerciseCardLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  exerciseCardIconBox: {
    width: 50,
    height: 50,
    borderRadius: 12,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing.md,
  },
  exerciseCardContent: {
    flex: 1,
  },
  exerciseCardTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    color: colors.text,
    marginBottom: 4,
  },
  exerciseCardDescription: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  benefitsRow: {
    flexDirection: "row",
    gap: spacing.xs,
    flexWrap: "wrap",
  },
  benefitBadge: {
    fontSize: typography.sizes.xs,
    color: "#10B981",
    fontWeight: typography.weights.semibold,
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

  // Practice Overlay Styles
  practiceOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.white,
    zIndex: 1000,
  },
  practiceContainer: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    justifyContent: "space-between",
    paddingVertical: spacing.lg,
  },
  practiceHeader: {
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F3F4F6",
  },
  exerciseTitleLarge: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: colors.text,
    textAlign: "center",
  },
  exerciseSubtitle: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    textAlign: "center",
    marginTop: spacing.xs,
  },
  breathingAnimationContainer: {
    alignItems: "center",
    justifyContent: "center",
    marginVertical: spacing.lg,
  },
  breathingCircle: {
    width: 180,
    height: 180,
    borderRadius: 90,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 8,
  },
  phaseLabel: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.white,
    marginBottom: spacing.xs,
  },
  countdownLarge: {
    fontSize: 56,
    fontWeight: typography.weights.bold,
    color: colors.white,
  },
  phaseIndicator: {
    flexDirection: "row",
    justifyContent: "center",
    gap: spacing.sm,
    marginVertical: spacing.lg,
  },
  phaseDot: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center",
  },
  phaseDotActive: {
    backgroundColor: colors.primary,
  },
  phaseDotText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    color: colors.text,
  },
  playPauseContainer: {
    alignItems: "center",
    marginVertical: spacing.lg,
  },
  playPauseButton: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  tipsCardBreathing: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EFF6FF",
    borderRadius: 12,
    padding: spacing.md,
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  tipsIcon: {
    marginTop: 2,
  },
  tipsTextBreathing: {
    flex: 1,
    fontSize: typography.sizes.sm,
    color: colors.text,
    lineHeight: 20,
  },

  // Benefits Section
  benefitsSection: {
    marginTop: spacing.lg,
  },
  benefitsSectionTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.text,
    marginBottom: spacing.md,
  },
  benefitsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
  },
  benefitCard: {
    flex: 1,
    minWidth: "48%",
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.md,
    alignItems: "center",
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 2,
  },
  benefitTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.text,
    marginTop: spacing.sm,
    textAlign: "center",
  },
  benefitDesc: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    marginTop: 2,
    textAlign: "center",
  },
});
