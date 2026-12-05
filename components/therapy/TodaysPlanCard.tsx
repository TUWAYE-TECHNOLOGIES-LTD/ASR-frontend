import { MaterialCommunityIcons, Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useMemo } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import type { PracticeSession } from "../../utils/sessions";

interface TodaysPlanCardProps {
  sessions: PracticeSession[];
}

export type PlanStep = {
  id: string;
  title: string;
  duration: string;
  type: "warmup" | "sound" | "sentence" | "mindset" | "freespeak";
  route: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  color: string;
};

export function TodaysPlanCard({ sessions }: TodaysPlanCardProps) {
  const router = useRouter();

  // Extract weak sounds from past sessions if available
  const weakSounds = useMemo(() => {
    const set = new Set<string>();
    sessions.forEach((s) => (s.weak_sounds || []).forEach((w) => set.add(w)));
    return Array.from(set).slice(0, 3);
  }, [sessions]);

  const soundLabel = weakSounds.length > 0 ? `Target: /${weakSounds.join("/ /")}/` : "Target: /s/ /r/ /th/";

  const planSteps: PlanStep[] = [
    {
      id: "1",
      title: "Warm-up: Box Breathing",
      duration: "3 min",
      type: "warmup",
      route: "/(app)/practice/breathing",
      icon: "lungs",
      color: "#3DC896",
    },
    {
      id: "2",
      title: `Sound Practice (${soundLabel})`,
      duration: "5 min",
      type: "sound",
      route: "/(app)/practice/sound",
      icon: "waveform",
      color: "#00A8E8",
    },
    {
      id: "3",
      title: "Sentence Articulation & Fluency",
      duration: "5 min",
      type: "sentence",
      route: "/(app)/practice/sentence",
      icon: "format-quote-open",
      color: "#8B5CF6",
    },
    {
      id: "4",
      title: "Let's Talk Free Communication",
      duration: "2 min",
      type: "freespeak",
      route: "/(app)/communication",
      icon: "microphone",
      color: "#EC4899",
    },
  ];

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.badge}>
          <Ionicons name="sparkles" size={14} color="#00A8E8" />
          <Text style={styles.badgeText}>RECOMMENDED</Text>
        </View>
        <Text style={styles.totalTime}>~15 min total</Text>
      </View>

      <Text style={styles.title}>Today&apos;s Personalized Plan</Text>
      <Text style={styles.subtitle}>
        Guided daily sequence designed to build muscle control, clarity, and real-world confidence.
      </Text>

      <View style={styles.stepsList}>
        {planSteps.map((step, idx) => (
          <TouchableOpacity
            key={step.id}
            style={styles.stepRow}
            onPress={() => router.push(step.route as any)}
            activeOpacity={0.7}
            accessibilityLabel={`Plan step ${idx + 1}: ${step.title}`}
            accessibilityRole="button"
          >
            <View style={[styles.stepDot, { backgroundColor: step.color + "1A" }]}>
              <MaterialCommunityIcons name={step.icon} size={18} color={step.color} />
            </View>
            <Text style={styles.stepTitle} numberOfLines={1}>
              {step.title}
            </Text>
            <Text style={styles.stepDuration}>{step.duration}</Text>
            <Ionicons name="chevron-forward" size={16} color="#94A3B8" />
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity
        style={styles.startBtn}
        onPress={() => router.push(planSteps[0].route as any)}
        accessibilityLabel="Start Today's Plan"
        accessibilityRole="button"
      >
        <Text style={styles.startBtnText}>Start Today&apos;s Plan</Text>
        <Ionicons name="play" size={18} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: "#00A8E8",
    shadowColor: "#00A8E8",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F0F9FF",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  badgeText: { fontSize: 11, fontWeight: "800", color: "#00A8E8" },
  totalTime: { fontSize: 13, fontWeight: "600", color: "#64748B" },
  title: { fontSize: 19, fontWeight: "800", color: "#1E293B" },
  subtitle: { fontSize: 13, color: "#64748B", marginTop: 4, marginBottom: 16, lineHeight: 18 },
  stepsList: { gap: 10, marginBottom: 16 },
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    gap: 10,
  },
  stepDot: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  stepTitle: { flex: 1, fontSize: 14, fontWeight: "700", color: "#1E293B" },
  stepDuration: { fontSize: 12, fontWeight: "600", color: "#64748B" },
  startBtn: {
    backgroundColor: "#00A8E8",
    paddingVertical: 14,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  startBtnText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
});
