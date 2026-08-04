import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLang } from "../../../contexts/LanguageContext";
import { LanguageToggle } from "../../../components/LanguageToggle";
import { useFreemium, ExerciseType as FreemiumExerciseType } from "../../../hooks/useFreemium";
import { FreemiumPaywall } from "../../../components/payment/FreemiumPaywall";
import PaymentModal from "../../../components/payment/PaymentModal";

type ExerciseType = "sound" | "word" | "sentence" | "mouth" | "breathing" | "voice" | "music";

export default function ExerciseScreen() {
  const router = useRouter();
  const { t } = useLang();
  const { hasFullAccess, canAccessExercise, setFreeExercise, reason, orgName, trialDaysLeft } = useFreemium();
  const [showPaywallModal, setShowPaywallModal] = useState(false);

  const showIntro = async (type: ExerciseType, route: string) => {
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

  const CATEGORIES = [
    {
      icon: "dumbbell",
      label: t("exercise_mouth"),
      description: t("exercise_mouth_desc"),
      route: "/(app)/practice/mouth",
      type: "mouth" as ExerciseType,
      color: "#3B82F6",
      bgColor: "#EFF6FF",
    },
    {
      icon: "volume-high",
      label: t("exercise_sound"),
      description: t("exercise_sound_desc"),
      route: "/(app)/practice/sound",
      type: "sound" as ExerciseType,
      color: "#8B5CF6",
      bgColor: "#F5F3FF",
    },
    {
      icon: "text",
      label: t("exercise_word"),
      description: t("exercise_word_desc"),
      route: "/(app)/practice/word",
      type: "word" as ExerciseType,
      color: "#EC4899",
      bgColor: "#FDF2F8",
    },
    {
      icon: "format-text",
      label: t("exercise_sentence"),
      description: t("exercise_sentence_desc"),
      route: "/(app)/practice/sentence",
      type: "sentence" as ExerciseType,
      color: "#F59E0B",
      bgColor: "#FFFBEB",
    },
    {
      icon: "lungs",
      label: t("exercise_breathing"),
      description: t("exercise_breathing_desc"),
      route: "/(app)/practice/breathing",
      type: "breathing" as ExerciseType,
      color: "#10B981",
      bgColor: "#F0FDF4",
    },
    {
      icon: "microphone-variant",
      label: t("exercise_voice"),
      description: t("exercise_voice_desc"),
      route: "/(app)/practice/voice",
      type: "voice" as ExerciseType,
      color: "#06B6D4",
      bgColor: "#ECFEFF",
    },
    {
      icon: "music-note-outline",
      label: t("exercise_music"),
      description: t("exercise_music_desc"),
      route: "/(app)/practice/music",
      type: "music" as ExerciseType,
      color: "#9333EA",
      bgColor: "#F3E8FF",
    },
  ];

  return (
    <SafeAreaView style={styles.container}>


      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push("/(app)/therapy" as any)}>
          <MaterialCommunityIcons
            name="chevron-left"
            size={28}
            color="#1E293B"
          />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>{t("exercise_header")}</Text>
          <LanguageToggle />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {!hasFullAccess && (
          <FreemiumPaywall
            reason={reason}
            orgName={orgName}
            trialDaysLeft={trialDaysLeft}
          />
        )}

        <Text style={styles.subtitle}>{t("exercise_sub")}</Text>

        <View style={styles.grid}>
          {CATEGORIES.map((item) => {
            const isLocked = !canAccessExercise(item.type as FreemiumExerciseType);

            return (
              <TouchableOpacity
                key={item.label}
                style={[styles.card, isLocked && styles.cardLocked]}
                activeOpacity={0.7}
                onPress={() => showIntro(item.type, item.route)}
              >
                {isLocked && (
                  <View style={styles.lockBadge}>
                    <MaterialCommunityIcons name="lock" size={14} color="white" />
                  </View>
                )}
                <View style={[styles.iconBox, { backgroundColor: item.bgColor }, isLocked && { opacity: 0.6 }]}>
                  <MaterialCommunityIcons
                    name={item.icon as any}
                    size={36}
                    color={item.color}
                  />
                </View>
                <Text style={[styles.cardTitle, isLocked && { color: "#94A3B8" }]}>{item.label}</Text>
                <Text style={styles.cardDescription}>{item.description}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Floating Emergency Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push("/(app)/therapy/guardian" as any)}
      >
        <MaterialCommunityIcons name="phone" size={28} color="#fff" />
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
    paddingVertical: 15,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  headerCenter: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  headerTitle: { fontSize: 20, fontWeight: "700", color: "#1E293B" },
  scrollContent: { padding: 20 },
  subtitle: {
    fontSize: 15,
    color: "#64748B",
    marginBottom: 25,
    lineHeight: 22,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  card: {
    width: "48%",
    backgroundColor: "white",
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    alignItems: "center",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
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
    top: 10,
    right: 10,
    backgroundColor: "#64748B",
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  iconBox: {
    width: 70,
    height: 70,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1E293B",
    textAlign: "center",
    marginBottom: 4,
  },
  cardDescription: {
    fontSize: 12,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 16,
  },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 90,
    backgroundColor: "#EF4444",
    width: 64,
    height: 64,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#EF4444",
    shadowOpacity: 0.4,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 12,
  },
});
