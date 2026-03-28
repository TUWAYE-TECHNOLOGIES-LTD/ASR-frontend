import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import RecordButton from "../../../components/audio/RecordButton";
import ScreenWrapper from "../../../components/layout/ScreenWrapper";
import PromptText from "../../../components/practice/PromptText";
import Button from "../../../components/ui/Button";
import { colors } from "../../../constants/colors";
import { spacing } from "../../../constants/spacing";
import { typography } from "../../../constants/typography";
import { useAudioRecorder } from "../../../hooks/useAudioRecorder";

import { useLang } from "../../../contexts/LanguageContext";

export default function WordPracticeScreen() {
  const router = useRouter();
  const { t } = useLang();
  const { isRecording, startRecording, stopRecording } = useAudioRecorder();

  const [pronunciation, setPronunciation] = useState<number | null>(90);
  const [fluency, setFluency] = useState<number | null>(85);

  const word = "Hello";

  const overallLabel = useMemo(() => {
    if (pronunciation == null || fluency == null) return "—";
    const avg = (pronunciation + fluency) / 2;
    if (avg >= 85) return t("practice_good");
    if (avg >= 70) return "Fair";
    return t("practice_keep");
  }, [fluency, pronunciation]);

  const onPressPlay = useCallback(() => {
    // Placeholder for TTS/audio playback (not implemented yet in this repo).
  }, []);

  const onToggleRecording = useCallback(async () => {
    if (isRecording) {
      await stopRecording();
      // Placeholder: in the future, we’ll compute these from ASR scoring.
      setPronunciation(90);
      setFluency(85);
      return;
    }

    setPronunciation(null);
    setFluency(null);
    await startRecording();
  }, [isRecording, startRecording, stopRecording]);

  return (
    <ScreenWrapper style={styles.screen}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.push("/(app)/exercise" as any)}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={10}
          style={styles.headerIconButton}
        >
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("word_header")}</Text>
        <View style={styles.headerRightSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.promptCard}>
          <PromptText text={word} style={styles.promptText} />
          <TouchableOpacity
            onPress={onPressPlay}
            accessibilityRole="button"
            accessibilityLabel="Play word audio"
            style={styles.playButton}
          >
            <Ionicons name="volume-high" size={20} color={colors.primary} />
          </TouchableOpacity>
        </View>

        <View style={styles.micSection}>
          <RecordButton
            isRecording={isRecording}
            onPress={onToggleRecording}
            style={styles.recordButton}
          />
        </View>

        <View style={styles.performanceCard}>
          <Text style={styles.performanceTitle}>{t("practice_your_performance")}</Text>
          <Text style={styles.performanceOverall}>{overallLabel}</Text>
          <Text style={styles.performanceDetails}>
            {t("practice_pronunciation")}:{" "}
            <Text style={styles.performanceValue}>{pronunciation == null ? "—" : `${pronunciation}%`}</Text>
            {"   "}{t("practice_fluency")}:{" "}
            <Text style={styles.performanceValue}>{fluency == null ? "—" : `${fluency}%`}</Text>
          </Text>
        </View>

        <Button title={t("practice_feedback_btn")} onPress={() => router.push("/(app)/feedback")} style={styles.feedbackButton} />
      </ScrollView>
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
  promptCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    paddingHorizontal: spacing.md,
    alignItems: "center",
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 2,
  },
  promptText: {
    paddingVertical: spacing.lg,
    paddingHorizontal: 0,
    fontSize: typography.sizes.xxxl,
    fontWeight: typography.weights.bold,
    color: colors.text,
  },
  playButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EAF2FF",
  },
  micSection: {
    alignItems: "center",
    paddingVertical: spacing.md,
  },
  recordButton: {
    width: 110,
    height: 110,
    borderRadius: 55,
  },
  performanceCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.lg,
    alignItems: "center",
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 2,
  },
  performanceTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  performanceOverall: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  performanceDetails: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
  },
  performanceValue: {
    fontWeight: typography.weights.semibold,
    color: colors.text,
  },
  feedbackButton: {
    marginTop: spacing.sm,
  },
});
