import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { Animated, ScrollView, StyleSheet, Text, TouchableOpacity, View, ActivityIndicator } from "react-native";
import ScreenWrapper from "../../../components/layout/ScreenWrapper";
import ExerciseIllustration from "../../../components/practice/ExerciseIllustration";

import { colors } from "../../../constants/colors";
import { spacing } from "../../../constants/spacing";
import { typography } from "../../../constants/typography";
import { useLang } from "../../../contexts/LanguageContext";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getSupabase } from "../../../lib/supabase";
import { PhysicalExercise } from "./mouth";

const BREATHING_SESSIONS_KEY = "breathing_sessions";

export default function BreathingExerciseScreen() {
  const router = useRouter();
  const { t, language } = useLang();
  const supabase = getSupabase();

  const [exercises, setExercises] = useState<PhysicalExercise[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [activeExercise, setActiveExercise] = useState<PhysicalExercise | null>(null);

  // Exercise state
  const [isActive, setIsActive] = useState(false);
  const [phase, setPhase] = useState<"inhale" | "hold" | "exhale" | "hold_out">("inhale");
  const [countdown, setCountdown] = useState(4);
  const [cycles, setCycles] = useState(0);
  const [completed, setCompleted] = useState(false);
  
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  
  const activeConfig = useMemo(() => {
    if (!activeExercise?.config) {
      return { inhale: 4, hold: 4, exhale: 4, hold_out: 4, cycles: 3 };
    }
    return {
      inhale: activeExercise.config.inhale || 4,
      hold: activeExercise.config.hold || 4,
      exhale: activeExercise.config.exhale || 4,
      hold_out: activeExercise.config.hold_out || 0,
      cycles: activeExercise.config.cycles || 3,
    };
  }, [activeExercise]);

  useEffect(() => {
    async function fetchExercises() {
      try {
        if (!supabase) throw new Error("Supabase not configured");
        const { data, error } = await supabase
          .from("physical_exercises")
          .select("*")
          .eq("type", "breathing")
          .eq("language", language === "luganda" ? "LG" : "EN")
          .eq("is_active", true)
          .order("sort_order", { ascending: true });

        if (error) throw error;
        
        if (data && data.length > 0) {
          setExercises(data);
        } else {
          loadFallback();
        }
      } catch (err) {
        console.error("Failed to fetch breathing exercises:", err);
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
        id: "b1",
        type: "breathing",
        title: "Box Breathing",
        description: "Inhale for 4s, hold for 4s, exhale for 4s, hold empty for 4s.",
        icon: "medical-outline",
        config: { inhale: 4, hold: 4, exhale: 4, hold_out: 4, cycles: 3 }
      },
      {
        id: "b2",
        type: "breathing",
        title: "Relaxing Breath (4-7-8)",
        description: "Inhale for 4s, hold for 7s, exhale slowly for 8s.",
        icon: "leaf-outline",
        config: { inhale: 4, hold: 7, exhale: 8, hold_out: 0, cycles: 3 }
      }
    ]);
  };

  // Main breathing loop
  useEffect(() => {
    if (!isActive) return;
    const interval = setInterval(() => {
      setCountdown(prev => {
        if (prev > 1) return prev - 1;
        const current = phaseRef.current;
        
        if (current === "inhale") { 
          if (activeConfig.hold > 0) {
            setPhase("hold"); return activeConfig.hold; 
          } else {
            setPhase("exhale"); return activeConfig.exhale; 
          }
        }
        if (current === "hold") { setPhase("exhale"); return activeConfig.exhale; }
        if (current === "exhale") {
          if (activeConfig.hold_out > 0) {
            setPhase("hold_out"); return activeConfig.hold_out;
          }
        }
        
        // Cycle complete (after exhale or hold_out)
        let isDone = false;
        setCycles(c => {
          const next = c + 1;
          if (next >= activeConfig.cycles) {
            setIsActive(false);
            setCompleted(true);
            isDone = true;
            // Save session
            AsyncStorage.getItem(BREATHING_SESSIONS_KEY).then(raw => {
              const existing = raw ? JSON.parse(raw) : [];
              AsyncStorage.setItem(BREATHING_SESSIONS_KEY, JSON.stringify([
                { id: Date.now(), title: activeExercise?.title, cycles: activeConfig.cycles, savedAt: Date.now() },
                ...existing,
              ].slice(0, 50)));
            });
          }
          return next;
        });
        
        if (isDone) return 0;
        
        setPhase("inhale");
        return activeConfig.inhale;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isActive, activeConfig, activeExercise]);

  // Animation effect
  useEffect(() => {
    if (phase === "inhale") {
      Animated.timing(scaleAnim, { toValue: 1.5, duration: activeConfig.inhale * 1000, useNativeDriver: true }).start();
    } else if (phase === "exhale") {
      Animated.timing(scaleAnim, { toValue: 1, duration: activeConfig.exhale * 1000, useNativeDriver: true }).start();
    }
  }, [phase, activeConfig]);

  const startExercise = (exercise: PhysicalExercise) => {
    setActiveExercise(exercise);
    setCompleted(false);
    setCycles(0);
    setPhase("inhale");
    const conf = exercise.config || { inhale: 4 };
    setCountdown(conf.inhale || 4);
    setIsActive(true);
  };

  const toggleExercise = () => {
    if (completed) { 
      setCompleted(false); 
      setCycles(0); 
      setPhase("inhale"); 
      setCountdown(activeConfig.inhale); 
    }
    setIsActive(a => !a);
    if (!isActive && !completed) { 
      setPhase("inhale"); 
      setCountdown(activeConfig.inhale); 
    }
  };

  const getPhaseText = () => {
    switch (phase) {
      case "inhale": return t("breathing_inhale") || "Inhale";
      case "hold": return t("breathing_hold") || "Hold";
      case "exhale": return t("breathing_exhale") || "Exhale";
      case "hold_out": return t("breathing_hold") || "Hold";
      default: return "";
    }
  };

  const getPhaseColor = () => {
    switch (phase) {
      case "inhale": return "#10B981";
      case "hold": return "#F59E0B";
      case "exhale": return "#3B82F6";
      case "hold_out": return "#8B5CF6";
      default: return "#10B981";
    }
  };

  return (
    <ScreenWrapper style={styles.screen}>
      <View style={styles.header}>
        <TouchableOpacity 
          onPress={() => {
            if (activeExercise && !completed) {
              setActiveExercise(null);
              setIsActive(false);
            } else {
              router.push("/(app)/exercise" as any);
            }
          }} 
          style={styles.headerIconButton}
        >
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{activeExercise ? activeExercise.title : t("breathing_header")}</Text>
        <View style={styles.headerRightSpacer} />
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {!activeExercise ? (
            <>
              <View style={styles.instructionCard}>
                <Text style={styles.instructionTitle}>{t("breathing_instruction_title")}</Text>
                <Text style={styles.instructionText}>{t("breathing_instruction_text")}</Text>
              </View>

              <Text style={styles.sectionTitle}>Select a Technique</Text>
              <View style={styles.exercisesList}>
                {exercises.map((exercise) => (
                  <TouchableOpacity
                    key={exercise.id}
                    style={styles.exerciseCard}
                    onPress={() => startExercise(exercise)}
                    activeOpacity={0.9}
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
                      <Text style={styles.exerciseDescription}>{exercise.description}</Text>
                    </View>
                    <Ionicons name="play-circle" size={32} color={colors.primary} />
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.benefitsCard}>
                <Text style={styles.benefitsTitle}>{t("breathing_benefits_title")}</Text>
                {[t("breathing_benefit1"), t("breathing_benefit2"), t("breathing_benefit3")].map((b, i) => (
                  <View key={i} style={styles.benefitItem}>
                    <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                    <Text style={styles.benefitText}>{b}</Text>
                  </View>
                ))}
              </View>
            </>
          ) : (
            <>
              {/* Cycle progress */}
              <View style={styles.cycleRow}>
                {Array.from({ length: activeConfig.cycles }).map((_, i) => (
                  <View key={i} style={[styles.cycleDot, i < cycles && styles.cycleDotDone]} />
                ))}
                <Text style={styles.cycleLabel}>{cycles}/{activeConfig.cycles} cycles</Text>
              </View>

              {completed ? (
                <View style={styles.completedCard}>
                  <Ionicons name="checkmark-circle" size={64} color="#10B981" />
                  <Text style={styles.completedTitle}>Well done!</Text>
                  <Text style={styles.completedSub}>You completed {activeConfig.cycles} breathing cycles of {activeExercise.title}.</Text>
                  <View style={styles.actionButtons}>
                    <TouchableOpacity style={styles.restartBtn} onPress={toggleExercise}>
                      <Text style={styles.restartBtnText}>Practice Again</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.backBtn} onPress={() => setActiveExercise(null)}>
                      <Text style={styles.backBtnText}>More Techniques</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <>
                  <View style={styles.breathingContainer}>
                    <Animated.View style={[styles.breathingCircle, {
                      transform: [{ scale: scaleAnim }],
                      backgroundColor: getPhaseColor(),
                    }]}>
                      <Text style={styles.phaseText}>
                        {getPhaseText()}
                      </Text>
                      <Text style={styles.countdownText}>{countdown}</Text>
                    </Animated.View>
                  </View>

                  <View style={styles.controlsContainer}>
                    <TouchableOpacity style={styles.controlButton} onPress={toggleExercise}>
                      <Ionicons name={isActive ? "pause" : "play"} size={32} color={colors.white} />
                    </TouchableOpacity>
                  </View>
                  
                  {activeExercise.illustration_url && (
                    <View style={styles.animationContainer}>
                      <ExerciseIllustration 
                        url={activeExercise.illustration_url} 
                        isPlaying={isActive}
                      />
                    </View>
                  )}
                </>
              )}
            </>
          )}
        </ScrollView>
      )}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: "#EAF6FF" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  headerIconButton: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: colors.white },
  headerTitle: { flex: 1, textAlign: "center", fontSize: typography.sizes.lg, fontWeight: typography.weights.semibold, color: colors.text },
  headerRightSpacer: { width: 40, height: 40 },
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.lg },
  instructionCard: { backgroundColor: "#F0FDF4", borderRadius: 16, padding: spacing.md, borderLeftWidth: 4, borderLeftColor: "#10B981" },
  instructionTitle: { fontSize: typography.sizes.md, fontWeight: typography.weights.semibold, color: colors.text, marginBottom: spacing.xs },
  instructionText: { fontSize: typography.sizes.sm, color: colors.textSecondary, lineHeight: 20 },
  sectionTitle: { fontSize: typography.sizes.md, fontWeight: typography.weights.semibold, color: colors.text, marginBottom: spacing.xs, marginTop: spacing.md },
  exercisesList: { gap: spacing.md },
  exerciseCard: { backgroundColor: colors.white, borderRadius: 16, padding: spacing.md, flexDirection: "row", alignItems: "center", shadowColor: colors.black, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 10, elevation: 2 },
  exerciseIllustrationBox: { width: 60, height: 60, marginRight: spacing.md },
  illustration: { borderRadius: 12 },
  exerciseContent: { flex: 1, paddingRight: spacing.sm },
  exerciseTitle: { fontSize: typography.sizes.md, fontWeight: typography.weights.semibold, color: colors.text, marginBottom: 4 },
  exerciseDescription: { fontSize: typography.sizes.sm, color: colors.textSecondary, lineHeight: 18 },
  cycleRow: { flexDirection: "row", alignItems: "center", gap: 8, justifyContent: "center" },
  cycleDot: { width: 16, height: 16, borderRadius: 8, backgroundColor: "#E2E8F0" },
  cycleDotDone: { backgroundColor: "#10B981" },
  cycleLabel: { fontSize: 13, color: "#64748B", marginLeft: 8 },
  completedCard: { backgroundColor: "white", borderRadius: 20, padding: 30, alignItems: "center", elevation: 2 },
  completedTitle: { fontSize: 24, fontWeight: "800", color: "#10B981", marginTop: 12 },
  completedSub: { fontSize: 14, color: "#64748B", marginTop: 6, textAlign: "center" },
  actionButtons: { width: "100%", gap: spacing.md, marginTop: spacing.xl },
  restartBtn: { backgroundColor: "#10B981", borderRadius: 14, paddingVertical: 14, alignItems: "center" },
  restartBtnText: { color: "white", fontWeight: "700", fontSize: 16 },
  backBtn: { backgroundColor: "#F1F5F9", borderRadius: 14, paddingVertical: 14, alignItems: "center" },
  backBtnText: { color: colors.text, fontWeight: "600", fontSize: 16 },
  breathingContainer: { alignItems: "center", justifyContent: "center", paddingVertical: spacing.xxl },
  breathingCircle: { width: 200, height: 200, borderRadius: 100, alignItems: "center", justifyContent: "center", elevation: 8 },
  phaseText: { fontSize: typography.sizes.lg, fontWeight: typography.weights.bold, color: colors.white, marginBottom: spacing.xs },
  countdownText: { fontSize: 48, fontWeight: typography.weights.bold, color: colors.white },
  controlsContainer: { alignItems: "center", paddingVertical: spacing.md },
  controlButton: { width: 70, height: 70, borderRadius: 35, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", elevation: 6 },
  animationContainer: { width: "100%", paddingHorizontal: spacing.xl, marginTop: spacing.lg, alignItems: "center" },
  benefitsCard: { backgroundColor: colors.white, borderRadius: 16, padding: spacing.lg, elevation: 2, marginTop: spacing.lg },
  benefitsTitle: { fontSize: typography.sizes.md, fontWeight: typography.weights.semibold, color: colors.text, marginBottom: spacing.md },
  benefitItem: { flexDirection: "row", alignItems: "center", marginBottom: spacing.sm, gap: spacing.sm },
  benefitText: { fontSize: typography.sizes.sm, color: colors.textSecondary, flex: 1 },
});
