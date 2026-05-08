import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import ScreenWrapper from "../../../components/layout/ScreenWrapper";
import { colors } from "../../../constants/colors";
import { spacing } from "../../../constants/spacing";
import { typography } from "../../../constants/typography";
import { useLang } from "../../../contexts/LanguageContext";
import AsyncStorage from "@react-native-async-storage/async-storage";

const TOTAL_CYCLES = 3;
const BREATHING_SESSIONS_KEY = "breathing_sessions";

// Type definitions
type PracticeMode = "list" | "practice";
interface BreathingTechnique {
  id: string;
  name: string;
}

export default function BreathingExerciseScreen() {
  const router = useRouter();
  const { t } = useLang();

  // Exercise state
  const [isActive, setIsActive] = useState(false);
  const [phase, setPhase] = useState<"inhale" | "hold" | "exhale">("inhale");
  const [countdown, setCountdown] = useState(4);
  const [cycles, setCycles] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [scaleAnim] = useState(new Animated.Value(1));
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  // Main breathing loop
  useEffect(() => {
    if (!isActive) return;
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev > 1) return prev - 1;
        const current = phaseRef.current;
        if (current === "inhale") {
          setPhase("hold");
          return 4;
        }
        if (current === "hold") {
          setPhase("exhale");
          return 4;
        }
        // exhale done — one cycle complete
        setCycles((c) => {
          const next = c + 1;
          if (next >= TOTAL_CYCLES) {
            setIsActive(false);
            setCompleted(true);
            // Save session
            AsyncStorage.getItem(BREATHING_SESSIONS_KEY).then((raw) => {
              const existing = raw ? JSON.parse(raw) : [];
              AsyncStorage.setItem(
                BREATHING_SESSIONS_KEY,
                JSON.stringify(
                  [
                    {
                      id: Date.now(),
                      cycles: TOTAL_CYCLES,
                      savedAt: Date.now(),
                    },
                    ...existing,
                  ].slice(0, 50),
                ),
              );
            });
          }
          return next;
        });
        setPhase("inhale");
        return 4;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isActive]);

  // Animation effect
  useEffect(() => {
    if (phase === "inhale") {
      Animated.timing(scaleAnim, {
        toValue: 1.5,
        duration: 4000,
        useNativeDriver: true,
      }).start();
    } else if (phase === "exhale") {
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 4000,
        useNativeDriver: true,
      }).start();
    }
  }, [phase]);

  const toggleExercise = () => {
    if (completed) {
      setCompleted(false);
      setCycles(0);
      setPhase("inhale");
      setCountdown(4);
    }
    setIsActive((a) => !a);
    if (!isActive) {
      setPhase("inhale");
      setCountdown(4);
    }
  };

  return (
    <ScreenWrapper style={styles.screen}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.push("/(app)/exercise" as any)}
          style={styles.headerIconButton}
        >
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("breathing_header")}</Text>
        <View style={styles.headerRightSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.instructionCard}>
          <Text style={styles.instructionTitle}>
            {t("breathing_instruction_title")}
          </Text>
          <Text style={styles.instructionText}>
            {t("breathing_instruction_text")}
          </Text>
        </View>

        {/* Cycle progress */}
        <View style={styles.cycleRow}>
          {Array.from({ length: TOTAL_CYCLES }).map((_, i) => (
            <View
              key={i}
              style={[styles.cycleDot, i < cycles && styles.cycleDotDone]}
            />
          ))}
          <Text style={styles.cycleLabel}>
            {cycles}/{TOTAL_CYCLES} cycles
          </Text>
        </View>

        {completed ? (
          <View style={styles.completedCard}>
            <Ionicons name="checkmark-circle" size={64} color="#10B981" />
            <Text style={styles.completedTitle}>Well done!</Text>
            <Text style={styles.completedSub}>
              You completed {TOTAL_CYCLES} breathing cycles.
            </Text>
            <TouchableOpacity
              style={styles.restartBtn}
              onPress={toggleExercise}
            >
              <Text style={styles.restartBtnText}>Practice Again</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.breathingContainer}>
              <Animated.View
                style={[
                  styles.breathingCircle,
                  {
                    transform: [{ scale: scaleAnim }],
                    backgroundColor:
                      phase === "inhale"
                        ? "#10B981"
                        : phase === "hold"
                          ? "#F59E0B"
                          : "#3B82F6",
                  },
                ]}
              >
                <Text style={styles.phaseText}>
                  {phase === "inhale"
                    ? t("breathing_inhale")
                    : phase === "hold"
                      ? t("breathing_hold")
                      : t("breathing_exhale")}
                </Text>
                <Text style={styles.countdownText}>{countdown}</Text>
              </Animated.View>
            </View>

            <View style={styles.controlsContainer}>
              <TouchableOpacity
                style={styles.controlButton}
                onPress={toggleExercise}
              >
                <Ionicons
                  name={isActive ? "pause" : "play"}
                  size={32}
                  color={colors.white}
                />
              </TouchableOpacity>
            </View>
          </>
        )}

        <View style={styles.benefitsCard}>
          <Text style={styles.benefitsTitle}>
            {t("breathing_benefits_title")}
          </Text>
          {[
            t("breathing_benefit1"),
            t("breathing_benefit2"),
            t("breathing_benefit3"),
          ].map((b, i) => (
            <View key={i} style={styles.benefitItem}>
              <Ionicons name="checkmark-circle" size={20} color="#10B981" />
              <Text style={styles.benefitText}>{b}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: "#EAF6FF" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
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
  headerRightSpacer: { width: 40, height: 40 },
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
  cycleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    justifyContent: "center",
  },
  cycleDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#E2E8F0",
  },
  cycleDotDone: { backgroundColor: "#10B981" },
  cycleLabel: { fontSize: 13, color: "#64748B", marginLeft: 8 },
  completedCard: {
    backgroundColor: "white",
    borderRadius: 20,
    padding: 30,
    alignItems: "center",
    elevation: 2,
  },
  completedTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: "#10B981",
    marginTop: 12,
  },
  completedSub: {
    fontSize: 14,
    color: "#64748B",
    marginTop: 6,
    textAlign: "center",
  },
  restartBtn: {
    backgroundColor: "#10B981",
    borderRadius: 14,
    paddingHorizontal: 30,
    paddingVertical: 14,
    marginTop: 20,
  },
  restartBtnText: { color: "white", fontWeight: "700", fontSize: 16 },
  breathingContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.xxl,
  },
  breathingCircle: {
    width: 200,
    height: 200,
    borderRadius: 100,
    alignItems: "center",
    justifyContent: "center",
    elevation: 8,
  },
  phaseText: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.white,
    marginBottom: spacing.xs,
  },
  countdownText: {
    fontSize: 48,
    fontWeight: typography.weights.bold,
    color: colors.white,
  },
  controlsContainer: { alignItems: "center", paddingVertical: spacing.md },
  controlButton: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    elevation: 6,
  },
  benefitsCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.lg,
    elevation: 2,
  },
  benefitsTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    color: colors.text,
    marginBottom: spacing.md,
  },
  benefitItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  benefitText: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    flex: 1,
  },
});
