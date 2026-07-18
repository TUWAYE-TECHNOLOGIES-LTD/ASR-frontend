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
import AvatarIntro from "../../../components/therapy/AvatarIntro";

type ExerciseType = "sound" | "word" | "sentence" | "mouth" | "breathing" | "voice";

export default function ExerciseScreen() {
  const router = useRouter();
  const { t } = useLang();

  // Which exercise intro is showing
  const [introType, setIntroType]   = useState<ExerciseType | null>(null);
  const [introRoute, setIntroRoute] = useState<string>("");

  const showIntro = (type: ExerciseType, route: string) => {
    setIntroType(type);
    setIntroRoute(route);
  };

  const handleIntroDone = () => {
    const route = introRoute;
    setIntroType(null);
    setIntroRoute("");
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
  ];

  return (
    <SafeAreaView style={styles.container}>

      {/* ── Avatar Intro Modal ── */}
      <Modal
        visible={introType !== null}
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setIntroType(null)}
      >
        {introType !== null && (
          <AvatarIntro
            exerciseType={introType}
            onDone={handleIntroDone}
          />
        )}
      </Modal>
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
        <Text style={styles.subtitle}>{t("exercise_sub")}</Text>

        <View style={styles.grid}>
          {CATEGORIES.map((item) => (
            <TouchableOpacity
              key={item.label}
              style={styles.card}
              activeOpacity={0.7}
              onPress={() => showIntro(item.type, item.route)}
            >
              <View style={[styles.iconBox, { backgroundColor: item.bgColor }]}>
                <MaterialCommunityIcons
                  name={item.icon as any}
                  size={36}
                  color={item.color}
                />
              </View>
              <Text style={styles.cardTitle}>{item.label}</Text>
              <Text style={styles.cardDescription}>{item.description}</Text>
            </TouchableOpacity>
          ))}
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
