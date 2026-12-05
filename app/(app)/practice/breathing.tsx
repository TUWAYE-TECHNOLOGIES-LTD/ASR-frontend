import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { LanguageDropdownModal } from "../../../components/LanguageDropdownModal";
import BreathingVisualizerModal from "../../../components/practice/BreathingVisualizerModal";
import ExerciseIllustration from "../../../components/practice/ExerciseIllustration";
import { colors } from "../../../constants/colors";
import { useLang } from "../../../contexts/LanguageContext";
import { getSupabase } from "../../../lib/supabase";

export interface BreathingExercise {
  id: string;
  type?: string;
  title: string;
  description: string;
  illustration_url?: string;
  video_url?: string;
  icon?: string;
  config?: {
    inhale?: number;
    hold?: number;
    exhale?: number;
    hold_out?: number;
    cycles?: number;
  };
}

export default function BreathingExerciseScreen() {
  const router = useRouter();
  const { language } = useLang();
  const supabase = getSupabase();

  const [exercises, setExercises] = useState<BreathingExercise[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal & Session State
  const [selectedExercise, setSelectedExercise] = useState<BreathingExercise | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  useEffect(() => {
    async function fetchExercises() {
      try {
        if (!supabase) throw new Error("Supabase not configured");
        const { data, error } = await supabase
          .from("physical_exercises")
          .select("*")
          .eq("type", "breathing")
          .eq("language", language === "luganda" ? "LG" : language === "sw" ? "SW" : "EN")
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
        config: { inhale: 4, hold: 4, exhale: 4, hold_out: 4, cycles: 3 },
      },
      {
        id: "b2",
        type: "breathing",
        title: "Relaxing Breath (4-7-8)",
        description: "Inhale for 4s, hold for 7s, exhale slowly for 8s.",
        icon: "leaf-outline",
        config: { inhale: 4, hold: 7, exhale: 8, hold_out: 0, cycles: 3 },
      },
      {
        id: "b3",
        type: "breathing",
        title: "Diaphragmatic Deep Flow",
        description: "Deep belly breathing to steady speech pacing and reduce vocal tremors.",
        icon: "fitness-outline",
        config: { inhale: 5, hold: 2, exhale: 5, hold_out: 0, cycles: 4 },
      },
    ]);
  };

  const handleOpenExercise = (ex: BreathingExercise) => {
    setSelectedExercise(ex);
    setModalVisible(true);
  };

  const startGuidedSession = () => {
    if (exercises.length === 0) return;
    setSelectedExercise(exercises[0]);
    setModalVisible(true);
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header with Integrated Language Dropdown */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          hitSlop={10}
        >
          <Ionicons name="chevron-back" size={24} color="#64748B" />
        </TouchableOpacity>

        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle}>Diaphragmatic Breathing</Text>
          <Text style={styles.headerSub}>Respiratory Control for Speech</Text>
        </View>

        <LanguageDropdownModal />
      </View>

      {/* Interactive Biofeedback Breathing Modal */}
      <BreathingVisualizerModal
        visible={modalVisible}
        exercise={selectedExercise}
        onComplete={() => setModalVisible(false)}
        onClose={() => setModalVisible(false)}
      />

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#00A8E8" />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {/* Clinical Guidance Hero Card */}
          <View style={styles.heroCard}>
            <View style={styles.heroBadge}>
              <MaterialCommunityIcons name="lungs" size={16} color="#00A8E8" />
              <Text style={styles.heroBadgeText}>RESPIRATORY PHONATION SUPPORT</Text>
            </View>
            <Text style={styles.heroTitle}>Steady Breath, Clear Articulation</Text>
            <Text style={styles.heroDesc}>
              Deep diaphragmatic breathing stabilizes subglottal air pressure, reduces speech blocks, and provides continuous airflow for stammering and voice stamina.
            </Text>
          </View>

          {/* Full Guided Session Banner CTA */}
          <TouchableOpacity
            style={styles.guidedCard}
            onPress={startGuidedSession}
            activeOpacity={0.85}
          >
            <View style={styles.guidedIconBox}>
              <Ionicons name="sparkles" size={26} color="#FFFFFF" />
            </View>
            <View style={styles.guidedTextWrap}>
              <Text style={styles.guidedTitle}>Start Guided Respiratory Flow</Text>
              <Text style={styles.guidedSub}>3 Drills • 5 Minutes • Full Pacing</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#FFFFFF" />
          </TouchableOpacity>

          {/* Section Header */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Breathing Techniques</Text>
            <Text style={styles.sectionCount}>{exercises.length} Drills Available</Text>
          </View>

          {/* Exercise List */}
          <View style={styles.exercisesList}>
            {exercises.map((exercise, index) => (
              <TouchableOpacity
                key={exercise.id || index}
                style={styles.exerciseCard}
                onPress={() => handleOpenExercise(exercise)}
                activeOpacity={0.85}
              >
                <View style={styles.exerciseIconBox}>
                  <ExerciseIllustration
                    url={exercise.illustration_url}
                    fallbackIcon={exercise.icon || "medical-outline"}
                    isPlaying={false}
                  />
                </View>

                <View style={styles.exerciseContent}>
                  <Text style={styles.exerciseTitle}>{exercise.title}</Text>
                  <Text style={styles.exerciseDescription} numberOfLines={2}>
                    {exercise.description}
                  </Text>

                  <View style={styles.cycleBadgeRow}>
                    <View style={styles.tagBadge}>
                      <Ionicons name="timer-outline" size={12} color="#00A8E8" />
                      <Text style={styles.tagBadgeText}>
                        {exercise.config?.inhale || 4}s Inhale • {exercise.config?.exhale || 4}s Exhale
                      </Text>
                    </View>
                  </View>
                </View>

                <Ionicons name="play-circle" size={36} color="#00A8E8" />
              </TouchableOpacity>
            ))}
          </View>

          {/* Clinical Benefits Card */}
          <View style={styles.benefitsCard}>
            <Text style={styles.benefitsTitle}>Clinical Benefits of Diaphragmatic Control</Text>
            {[
              "Eliminates clavicular (shallow) chest breathing during speech",
              "Maintains steady air pressure to prevent speech blockages",
              "Calms the nervous system and relaxes throat tension",
            ].map((benefit, i) => (
              <View key={i} style={styles.benefitItem}>
                <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                <Text style={styles.benefitText}>{benefit}</Text>
              </View>
            ))}
          </View>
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

  content: { padding: 20, paddingBottom: 40, gap: 16, width: '100%', maxWidth: 800, alignSelf: 'center' },

  /* Hero Banner */
  heroCard: {
    backgroundColor: "#0F172A",
    borderRadius: 20,
    padding: 20,
    gap: 10,
  },
  heroBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(0, 168, 232, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    alignSelf: "flex-start",
  },
  heroBadgeText: { color: "#00A8E8", fontSize: 10, fontWeight: "800", letterSpacing: 0.5 },
  heroTitle: { color: "#FFFFFF", fontSize: 19, fontWeight: "800" },
  heroDesc: { color: "#94A3B8", fontSize: 13, lineHeight: 19 },

  /* Guided Flow CTA */
  guidedCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#00A8E8",
    padding: 16,
    borderRadius: 20,
    gap: 14,
    shadowColor: "#00A8E8",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  guidedIconBox: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  guidedTextWrap: { flex: 1 },
  guidedTitle: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
  guidedSub: { color: "#E0F2FE", fontSize: 12, marginTop: 2, fontWeight: "600" },

  /* Section Header */
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 6,
  },
  sectionTitle: { fontSize: 16, fontWeight: "800", color: "#0F172A" },
  sectionCount: { fontSize: 12, fontWeight: "600", color: "#64748B" },

  /* Exercise Items */
  exercisesList: { gap: 12 },
  exerciseCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  exerciseIconBox: { width: 60, height: 60, borderRadius: 14, overflow: "hidden" },
  exerciseContent: { flex: 1, gap: 4 },
  exerciseTitle: { fontSize: 16, fontWeight: "800", color: "#0F172A" },
  exerciseDescription: { fontSize: 12, color: "#64748B", lineHeight: 17 },
  cycleBadgeRow: { flexDirection: "row", marginTop: 4 },
  tagBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#F0F9FF",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  tagBadgeText: { fontSize: 11, fontWeight: "700", color: "#00A8E8" },

  /* Benefits */
  benefitsCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 18,
    gap: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginTop: 10,
  },
  benefitsTitle: { fontSize: 15, fontWeight: "800", color: "#0F172A" },
  benefitItem: { flexDirection: "row", alignItems: "center", gap: 10 },
  benefitText: { fontSize: 13, color: "#475569", flex: 1, lineHeight: 18 },
});
