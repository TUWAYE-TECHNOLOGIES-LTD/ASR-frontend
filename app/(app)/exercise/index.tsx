import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LanguageDropdownModal } from "../../../components/LanguageDropdownModal";
import { FreemiumPaywall } from "../../../components/payment/FreemiumPaywall";
import PaymentModal from "../../../components/payment/PaymentModal";
import { useLang } from "../../../contexts/LanguageContext";
import { ExerciseType as FreemiumExerciseType, useFreemium } from "../../../hooks/useFreemium";

type ExerciseType = "sound" | "word" | "sentence" | "mouth" | "breathing" | "voice" | "music" | "mindset";

interface CategoryItem {
  icon: string;
  label: string;
  description: string;
  route: string;
  type: ExerciseType;
  color: string;
  bgColor: string;
  section: string;
}

export default function ExerciseScreen() {
  const router = useRouter();
  const { t } = useLang();
  const { hasFullAccess, canAccessExercise, setFreeExercise, reason, orgName, trialDaysLeft } = useFreemium();
  const [showPaywallModal, setShowPaywallModal] = useState(false);

  const showIntro = async (type: ExerciseType, route: string) => {
    if (type === "mindset") {
      router.push(route as any);
      return;
    }
    const isAllowed = canAccessExercise(type as FreemiumExerciseType);
    if (!isAllowed) {
      setShowPaywallModal(true);
      return;
    }
    if (!hasFullAccess) {
      await setFreeExercise(type as FreemiumExerciseType);
    }
    router.push(route as any);
  };

  const CATEGORIES: CategoryItem[] = [
    {
      icon: "face-recognition",
      label: t("exercise_mouth"),
      description: t("exercise_mouth_desc"),
      route: "/(app)/practice/mouth",
      type: "mouth",
      color: "#0284C7",
      bgColor: "#F0F9FF",
      section: "Warm-Up & Motor Preparation",
    },
    {
      icon: "lungs",
      label: t("exercise_breathing"),
      description: t("exercise_breathing_desc"),
      route: "/(app)/practice/breathing",
      type: "breathing",
      color: "#059669",
      bgColor: "#ECFDF5",
      section: "Warm-Up & Motor Preparation",
    },
    {
      icon: "volume-high",
      label: t("exercise_sound"),
      description: t("exercise_sound_desc"),
      route: "/(app)/practice/sound",
      type: "sound",
      color: "#7C3AED",
      bgColor: "#F5F3FF",
      section: "Core Speech & Articulation",
    },
    {
      icon: "text-box-outline",
      label: t("exercise_word"),
      description: t("exercise_word_desc"),
      route: "/(app)/practice/word",
      type: "word",
      color: "#DB2777",
      bgColor: "#FDF2F8",
      section: "Core Speech & Articulation",
    },
    {
      icon: "format-text",
      label: t("exercise_sentence"),
      description: t("exercise_sentence_desc"),
      route: "/(app)/practice/sentence",
      type: "sentence",
      color: "#D97706",
      bgColor: "#FFFBEB",
      section: "Core Speech & Articulation",
    },
    {
      icon: "microphone-variant",
      label: t("exercise_voice"),
      description: t("exercise_voice_desc"),
      route: "/(app)/practice/voice",
      type: "voice",
      color: "#0891B2",
      bgColor: "#ECFEFF",
      section: "Core Speech & Articulation",
    },
    {
      icon: "heart-pulse",
      label: "Confidence & Mindset",
      description: "Mood check, fear hierarchy & speech affirmations",
      route: "/(app)/practice/mindset",
      type: "mindset",
      color: "#E11D48",
      bgColor: "#FFF1F2",
      section: "Mindset & Melodic Therapy",
    },
    {
      icon: "music-note",
      label: t("exercise_music"),
      description: t("exercise_music_desc"),
      route: "/(app)/practice/music",
      type: "music",
      color: "#9333EA",
      bgColor: "#F3E8FF",
      section: "Mindset & Melodic Therapy",
    },
  ];

  const sections = Array.from(new Set(CATEGORIES.map((c) => c.section)));

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header Bar */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.push("/(app)/therapy" as any)}
          style={styles.backBtn}
          accessibilityLabel="Back to Therapy Dashboard"
          accessibilityRole="button"
        >
          <Ionicons name="chevron-back" size={24} color="#64748B" />
        </TouchableOpacity>

        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle}>{t("exercise_header")}</Text>
          <Text style={styles.headerSub}>Select a Practice Module</Text>
        </View>

        <LanguageDropdownModal />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Freemium Banner if trial or org status active */}
        {!hasFullAccess && (
          <FreemiumPaywall
            reason={reason}
            orgName={orgName}
            trialDaysLeft={trialDaysLeft}
          />
        )}

        {/* Hero Catalog Card */}
        <View style={styles.heroCard}>
          <View style={styles.heroBadge}>
            <MaterialCommunityIcons name="layers-outline" size={14} color="#00A8E8" />
            <Text style={styles.heroBadgeText}>8 SCIENTIFICALLY DESIGNED MODULES</Text>
          </View>
          <Text style={styles.heroTitle}>Speech Practice Catalog</Text>
          <Text style={styles.heroSub}>
            {t("exercise_sub")}
          </Text>
        </View>

        {/* Categorized Module Sections */}
        {sections.map((sec) => {
          const items = CATEGORIES.filter((c) => c.section === sec);
          return (
            <View key={sec} style={styles.sectionWrap}>
              <View style={styles.sectionHeaderRow}>
                <View style={styles.sectionDot} />
                <Text style={styles.sectionTitle}>{sec}</Text>
              </View>

              <View style={styles.grid}>
                {items.map((item) => {
                  const isLocked = !canAccessExercise(item.type as FreemiumExerciseType);

                  return (
                    <TouchableOpacity
                      key={item.label}
                      style={[styles.card, isLocked && styles.cardLocked]}
                      activeOpacity={0.8}
                      onPress={() => showIntro(item.type, item.route)}
                    >
                      {isLocked && (
                        <View style={styles.lockBadge}>
                          <MaterialCommunityIcons name="lock" size={12} color="#FFFFFF" />
                        </View>
                      )}

                      <View
                        style={[
                          styles.iconBox,
                          { backgroundColor: item.bgColor },
                          isLocked && { opacity: 0.6 },
                        ]}
                      >
                        <MaterialCommunityIcons
                          name={item.icon as any}
                          size={32}
                          color={item.color}
                        />
                      </View>

                      <Text
                        style={[
                          styles.cardTitle,
                          isLocked && { color: "#94A3B8" },
                        ]}
                        numberOfLines={1}
                      >
                        {item.label}
                      </Text>

                      <Text style={styles.cardDescription} numberOfLines={2}>
                        {item.description}
                      </Text>

                      <View style={styles.cardFooterRow}>
                        <Text
                          style={[
                            styles.actionText,
                            { color: isLocked ? "#94A3B8" : item.color },
                          ]}
                        >
                          {isLocked ? "Unlock Plan" : "Start Session"}
                        </Text>
                        <Ionicons
                          name="chevron-forward"
                          size={14}
                          color={isLocked ? "#94A3B8" : item.color}
                        />
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          );
        })}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Floating Emergency Call Button */}
      <TouchableOpacity
        style={styles.fab}
        activeOpacity={0.85}
        onPress={() => router.push("/(app)/therapy/guardian" as any)}
        accessibilityLabel="Emergency Guardian Call"
        accessibilityRole="button"
      >
        <MaterialCommunityIcons name="phone" size={26} color="#FFFFFF" />
      </TouchableOpacity>

      <PaymentModal
        visible={showPaywallModal}
        onClose={() => setShowPaywallModal(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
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
  scrollContent: { padding: 20, gap: 20, width: '100%', maxWidth: 900, alignSelf: 'center' },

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

  /* Section Styling */
  sectionWrap: { gap: 12 },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sectionDot: {
    width: 6,
    height: 18,
    borderRadius: 3,
    backgroundColor: "#00A8E8",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
    letterSpacing: 0.2,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 12,
  },
  card: {
    width: "48%",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    ...Platform.select({
      ios: {
        shadowColor: "#0F172A",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
      },
      android: { elevation: 2 },
    }),
  },
  cardLocked: {
    backgroundColor: "#F8FAFC",
    borderColor: "#CBD5E1",
  },
  lockBadge: {
    position: "absolute",
    top: 12,
    right: 12,
    backgroundColor: "#64748B",
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  iconBox: {
    width: 56,
    height: 56,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 4,
  },
  cardDescription: {
    fontSize: 11,
    color: "#64748B",
    lineHeight: 15,
    minHeight: 30,
  },
  cardFooterRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  actionText: {
    fontSize: 11,
    fontWeight: "800",
  },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 90,
    backgroundColor: "#EF4444",
    width: 58,
    height: 58,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#EF4444",
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
});
