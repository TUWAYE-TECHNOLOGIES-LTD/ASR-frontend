import { MaterialCommunityIcons, Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export const ASSESSMENT_KEY = "user_speech_assessment";

export type SpeechCondition = "stuttering" | "aphasia" | "dysarthria" | "apraxia" | "general";

export interface SpeechAssessment {
  condition: SpeechCondition;
  birthYear: number;
  severity: number; // 1-5
  triggers: string[];
  goals: string[];
  dailyMinutes: number;
}

const CONDITIONS = [
  { id: "stuttering", title: "Stuttering / Fluency", desc: "Repetitions, prolongations, or blocks when speaking", icon: "waveform", color: "#00A8E8" },
  { id: "aphasia", title: "Aphasia (Post-Stroke)", desc: "Difficulty recalling words or structuring sentences", icon: "brain", color: "#8B5CF6" },
  { id: "dysarthria", title: "Dysarthria / Muscle Strength", desc: "Slurred speech due to muscle weakness or control", icon: "face-man-profile", color: "#3DC896" },
  { id: "apraxia", title: "Apraxia of Speech", desc: "Trouble coordinating mouth movements for sound production", icon: "lips", color: "#F59E0B" },
  { id: "general", title: "General Practice", desc: "Building general speaking confidence and pronunciation", icon: "account-voice", color: "#EC4899" },
] as const;

const TRIGGERS = [
  "Phone calls",
  "Talking to strangers",
  "Group & public settings",
  "Reading aloud",
  "Fast conversations",
  "No specific trigger",
];

const GOALS = [
  "Speak more clearly",
  "Reduce stuttering / blocks",
  "Build daily confidence",
  "Communicate basic needs",
  "Follow therapist assignments",
];

const AGE_GROUPS = [
  { label: "Child / Youth (Born 2008+)", year: 2012, desc: "Shorter sessions, music therapy & fun visual cues" },
  { label: "Young Adult (Born 1995-2007)", year: 1998, desc: "Real-world triggers, school/social speech confidence" },
  { label: "Adult (Born 1966-1994)", year: 1982, desc: "Workplace, phone call & daily communication focus" },
  { label: "Senior (Born 1965 or earlier)", year: 1958, desc: "Gentle pacing, post-stroke stroke/aphasia rehabilitation" },
];

export default function AssessmentScreen() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);

  const [condition, setCondition] = useState<SpeechCondition>("stuttering");
  const [birthYear, setBirthYear] = useState<number>(1995);
  const [severity, setSeverity] = useState<number>(3);
  const [selectedTriggers, setSelectedTriggers] = useState<string[]>(["Phone calls"]);
  const [selectedGoals, setSelectedGoals] = useState<string[]>(["Speak more clearly"]);
  const [dailyMinutes, setDailyMinutes] = useState<number>(15);

  const toggleTrigger = (item: string) => {
    if (selectedTriggers.includes(item)) {
      setSelectedTriggers(selectedTriggers.filter((t) => t !== item));
    } else {
      setSelectedTriggers([...selectedTriggers, item]);
    }
  };

  const toggleGoal = (item: string) => {
    if (selectedGoals.includes(item)) {
      setSelectedGoals(selectedGoals.filter((g) => g !== item));
    } else {
      setSelectedGoals([...selectedGoals, item]);
    }
  };

  const handleFinish = async () => {
    const assessmentData: SpeechAssessment = {
      condition,
      birthYear,
      severity,
      triggers: selectedTriggers,
      goals: selectedGoals,
      dailyMinutes,
    };
    try {
      await AsyncStorage.setItem(ASSESSMENT_KEY, JSON.stringify(assessmentData));
    } catch (err) {
      console.error("Failed to save assessment:", err);
    }
    router.replace("/(auth)/login" as any);
  };

  const conditionObj = CONDITIONS.find((c) => c.id === condition) || CONDITIONS[0];
  const ageGroupObj = AGE_GROUPS.find((g) => Math.abs(birthYear - g.year) < 10) || AGE_GROUPS[1];

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      {/* Header Bar */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => (step > 1 ? setStep((step - 1) as any) : router.back())}
          accessibilityLabel="Go back step"
          accessibilityRole="button"
        >
          <Ionicons name="chevron-back" size={24} color="#64748B" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{step === 5 ? "Your Personalized Plan" : "Speech Profile Setup"}</Text>
        <Text style={styles.stepIndicator}>{step} of 5</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Step 1: Condition Selector & Age Group */}
        {step === 1 && (
          <View style={styles.stepContainer}>
            <Text style={styles.title}>What describes your speech goal?</Text>
            <Text style={styles.subtitle}>Select your primary area of practice to calibrate your daily exercises.</Text>

            <View style={styles.cardList}>
              {CONDITIONS.map((item) => {
                const selected = condition === item.id;
                return (
                  <TouchableOpacity
                    key={item.id}
                    style={[styles.card, selected && { borderColor: item.color, backgroundColor: item.color + "0A" }]}
                    onPress={() => setCondition(item.id as SpeechCondition)}
                    activeOpacity={0.8}
                    accessibilityLabel={item.title}
                    accessibilityRole="button"
                  >
                    <View style={[styles.iconBox, { backgroundColor: item.color + "1F" }]}>
                      <MaterialCommunityIcons name={item.icon as any} size={28} color={item.color} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardTitle}>{item.title}</Text>
                      <Text style={styles.cardDesc}>{item.desc}</Text>
                    </View>
                    {selected && <Ionicons name="checkmark-circle" size={24} color={item.color} />}
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.sectionLabel, { marginTop: 22, marginBottom: 8 }]}>Select Age Group / Birth Era</Text>
            <View style={{ gap: 8 }}>
              {AGE_GROUPS.map((group) => {
                const isSelected = Math.abs(birthYear - group.year) < 10;
                return (
                  <TouchableOpacity
                    key={group.label}
                    style={[styles.card, isSelected && { borderColor: "#00A8E8", backgroundColor: "#F0F9FF" }]}
                    onPress={() => setBirthYear(group.year)}
                    activeOpacity={0.8}
                    accessibilityLabel={group.label}
                    accessibilityRole="button"
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 14, fontWeight: "700", color: "#1E293B" }}>{group.label}</Text>
                      <Text style={{ fontSize: 12, color: "#64748B", marginTop: 2 }}>{group.desc}</Text>
                    </View>
                    {isSelected && <Ionicons name="checkmark-circle" size={22} color="#00A8E8" />}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* Step 2: Severity Rating */}
        {step === 2 && (
          <View style={styles.stepContainer}>
            <Text style={styles.title}>How much does speech difficulty affect your day?</Text>
            <Text style={styles.subtitle}>Rate how challenging speaking feels in your daily routine.</Text>

            <View style={styles.ratingContainer}>
              {[1, 2, 3, 4, 5].map((level) => {
                const selected = severity === level;
                const labels = ["Mild", "Moderate", "Substantial", "Severe", "Profound"];
                return (
                  <TouchableOpacity
                    key={level}
                    style={[styles.ratingTile, selected && styles.ratingTileSelected]}
                    onPress={() => setSeverity(level)}
                    accessibilityLabel={`Severity level ${level} ${labels[level - 1]}`}
                    accessibilityRole="button"
                  >
                    <Text style={[styles.ratingNumber, selected && styles.ratingNumberSelected]}>{level}</Text>
                    <Text style={[styles.ratingLabel, selected && styles.ratingLabelSelected]}>{labels[level - 1]}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* Step 3: Situation Triggers */}
        {step === 3 && (
          <View style={styles.stepContainer}>
            <Text style={styles.title}>Where is speaking hardest?</Text>
            <Text style={styles.subtitle}>Select all situations where you experience hesitation or difficulty.</Text>

            <View style={styles.chipGrid}>
              {TRIGGERS.map((item) => {
                const active = selectedTriggers.includes(item);
                return (
                  <TouchableOpacity
                    key={item}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => toggleTrigger(item)}
                    accessibilityLabel={`Trigger ${item}`}
                    accessibilityRole="button"
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{item}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* Step 4: Goals & Daily Commitment */}
        {step === 4 && (
          <View style={styles.stepContainer}>
            <Text style={styles.title}>Your Goals & Daily Commitment</Text>
            <Text style={styles.subtitle}>Set your target objectives and practice time commitment.</Text>

            <Text style={styles.sectionLabel}>Select Your Priorities</Text>
            <View style={styles.chipGrid}>
              {GOALS.map((goal) => {
                const active = selectedGoals.includes(goal);
                return (
                  <TouchableOpacity
                    key={goal}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => toggleGoal(goal)}
                    accessibilityLabel={`Goal ${goal}`}
                    accessibilityRole="button"
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{goal}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.sectionLabel, { marginTop: 24 }]}>Daily Practice Target</Text>
            <View style={styles.timeRow}>
              {[5, 10, 15, 20].map((mins) => {
                const selected = dailyMinutes === mins;
                return (
                  <TouchableOpacity
                    key={mins}
                    style={[styles.timeCard, selected && styles.timeCardSelected]}
                    onPress={() => setDailyMinutes(mins)}
                    accessibilityLabel={`${mins} minutes daily practice`}
                    accessibilityRole="button"
                  >
                    <Text style={[styles.timeNumber, selected && styles.timeNumberSelected]}>{mins}</Text>
                    <Text style={[styles.timeUnit, selected && styles.timeUnitSelected]}>MIN/DAY</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* Step 5: Your Personalized Plan Confirmation Summary */}
        {step === 5 && (
          <View style={styles.stepContainer}>
            <View style={{ alignItems: "center", marginBottom: 16 }}>
              <View style={[styles.iconBox, { backgroundColor: "#E0F4FD", width: 64, height: 64, borderRadius: 32 }]}>
                <Ionicons name="sparkles" size={32} color="#00A8E8" />
              </View>
              <Text style={[styles.title, { textAlign: "center", marginTop: 12 }]}>Your Plan is Ready! 🎉</Text>
              <Text style={[styles.subtitle, { textAlign: "center", marginBottom: 12 }]}>
                We tailored your daily speech program based on your assessment profile.
              </Text>
            </View>

            {/* Profile Summary Badge */}
            <View style={{ backgroundColor: "#FFFFFF", borderRadius: 16, padding: 16, borderWidth: 1, borderColor: "#E2E8F0", marginBottom: 16 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 10 }}>
                <MaterialCommunityIcons name={conditionObj.icon as any} size={24} color={conditionObj.color} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: "700", color: "#1E293B" }}>{conditionObj.title}</Text>
                  <Text style={{ fontSize: 12, color: "#00A8E8", fontWeight: "700", marginTop: 2 }}>{ageGroupObj.label}</Text>
                  <Text style={{ fontSize: 12, color: "#64748B", marginTop: 2 }}>Level {severity} Severity · {dailyMinutes} Min Daily Practice</Text>
                </View>
              </View>
              {selectedTriggers.length > 0 && (
                <Text style={{ fontSize: 13, color: "#475569", marginTop: 4 }}>
                  <Text style={{ fontWeight: "700" }}>Focus Situations: </Text>
                  {selectedTriggers.join(", ")}
                </Text>
              )}
            </View>

            {/* Recommended Daily Sequence */}
            <Text style={styles.sectionLabel}>Your Recommended Daily Sequence</Text>
            <View style={{ gap: 10, marginTop: 8 }}>
              <View style={styles.planStepRow}>
                <View style={[styles.planDot, { backgroundColor: "#ECFDF5" }]}>
                  <MaterialCommunityIcons name="lungs" size={18} color="#3DC896" />
                </View>
                <Text style={styles.planStepTitle}>1. Box Breathing Warm-up (3 min)</Text>
              </View>

              <View style={styles.planStepRow}>
                <View style={[styles.planDot, { backgroundColor: "#F0F9FF" }]}>
                  <MaterialCommunityIcons name="waveform" size={18} color="#00A8E8" />
                </View>
                <Text style={styles.planStepTitle}>2. Targeted Sound Practice (5 min)</Text>
              </View>

              <View style={styles.planStepRow}>
                <View style={[styles.planDot, { backgroundColor: "#F5F3FF" }]}>
                  <MaterialCommunityIcons name="format-quote-open" size={18} color="#8B5CF6" />
                </View>
                <Text style={styles.planStepTitle}>3. Sentence Articulation & Fluency (5 min)</Text>
              </View>

              <View style={styles.planStepRow}>
                <View style={[styles.planDot, { backgroundColor: "#FDF2F8" }]}>
                  <MaterialCommunityIcons name="microphone" size={18} color="#EC4899" />
                </View>
                <Text style={styles.planStepTitle}>4. Let's Talk Free Communication (2 min)</Text>
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Footer Navigation CTA */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => (step < 5 ? setStep((step + 1) as any) : handleFinish())}
          accessibilityLabel={step === 4 ? "Generate My Plan" : step === 5 ? "Start My Plan" : "Continue to next step"}
          accessibilityRole="button"
        >
          <Text style={styles.primaryBtnText}>
            {step === 4 ? "Generate My Plan ✨" : step === 5 ? "Start My Plan →" : "Continue"}
          </Text>
          {step < 5 && <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  headerTitle: { fontSize: 17, fontWeight: "700", color: "#1E293B" },
  stepIndicator: { fontSize: 13, fontWeight: "700", color: "#00A8E8" },
  content: { padding: 20 },
  stepContainer: { flex: 1 },
  title: { fontSize: 22, fontWeight: "800", color: "#1E293B", lineHeight: 28 },
  subtitle: { fontSize: 14, color: "#64748B", marginTop: 6, marginBottom: 20, lineHeight: 20 },
  cardList: { gap: 12 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "#E2E8F0",
    gap: 14,
  },
  iconBox: { width: 48, height: 48, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  cardTitle: { fontSize: 16, fontWeight: "700", color: "#1E293B" },
  cardDesc: { fontSize: 13, color: "#64748B", marginTop: 2, lineHeight: 18 },
  ratingContainer: { gap: 10 },
  ratingTile: {
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: "#E2E8F0",
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  ratingTileSelected: { borderColor: "#00A8E8", backgroundColor: "#F0F9FF" },
  ratingNumber: { fontSize: 20, fontWeight: "800", color: "#64748B" },
  ratingNumberSelected: { color: "#00A8E8" },
  ratingLabel: { fontSize: 15, fontWeight: "700", color: "#64748B" },
  ratingLabelSelected: { color: "#00A8E8" },
  sectionLabel: { fontSize: 14, fontWeight: "700", color: "#1E293B", marginBottom: 10 },
  chipGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  chip: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  chipActive: { backgroundColor: "#00A8E8", borderColor: "#00A8E8" },
  chipText: { fontSize: 14, color: "#475569", fontWeight: "600" },
  chipTextActive: { color: "#FFFFFF", fontWeight: "700" },
  timeRow: { flexDirection: "row", gap: 10 },
  timeCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: "#E2E8F0",
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: "center",
  },
  timeCardSelected: { borderColor: "#3DC896", backgroundColor: "#ECFDF5" },
  timeNumber: { fontSize: 22, fontWeight: "800", color: "#64748B" },
  timeNumberSelected: { color: "#3DC896" },
  timeUnit: { fontSize: 10, fontWeight: "800", color: "#94A3B8", marginTop: 2 },
  timeUnitSelected: { color: "#3DC896" },
  footer: { padding: 20, backgroundColor: "#FFFFFF", borderTopWidth: 1, borderTopColor: "#E2E8F0" },
  primaryBtn: {
    backgroundColor: "#00A8E8",
    paddingVertical: 14,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  primaryBtnText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  planStepRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 10,
  },
  planDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  planStepTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
    color: "#1E293B",
  },
});
