import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useAudioPlayer } from "expo-audio";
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
import { ttsService } from "../../../services/tts.service";

import { useLang } from "../../../contexts/LanguageContext";

export default function SentencePracticeScreen() {
  const router = useRouter();
  const { t } = useLang();
  const { isRecording, startRecording, stopRecording } = useAudioRecorder();

  const [pronunciation, setPronunciation] = useState<number | null>(null);
  const [fluency, setFluency] = useState<number | null>(null);

  const sentence = t("sentence_prompt");
  // Set to "lug" for Luganda prompts; keep "en" for Ugandan English.
  const ttsLanguage: "en" | "lug" = "lug";

  const overallLabel = useMemo(() => {
    if (pronunciation == null || fluency == null) return "—";
    const avg = (pronunciation + fluency) / 2;
    if (avg >= 85) return t("practice_excellent");
    if (avg >= 70) return t("practice_good");
    return t("practice_keep");
  }, [fluency, pronunciation]);

  const player = useAudioPlayer(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const onPressPlay = useCallback(async () => {
    if (isPlaying) return;
    try {
      setIsPlaying(true);
      const uri = ttsService.getAudioUrl(sentence, ttsLanguage);
      player.replace({ uri });
      player.play();
    } catch (e) {
      console.error("TTS error", e);
    } finally {
      setIsPlaying(false);
    }
  }, [isPlaying, player, sentence]);

  const onToggleRecording = useCallback(async () => {
    if (isRecording) {
      await stopRecording();
      setPronunciation(87);
      setFluency(83);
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
        <Text style={styles.headerTitle}>{t("sentence_header")}</Text>
        <View style={styles.headerRightSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.instructionCard}>
          <Text style={styles.instructionTitle}>
            {t("sentence_instruction_title")}
          </Text>
          <Text style={styles.instructionText}>
            {t("sentence_instruction_text")}
          </Text>
        </View>

        <View style={styles.promptCard}>
          <PromptText text={sentence} style={styles.promptText} />
          <TouchableOpacity
            onPress={onPressPlay}
            accessibilityRole="button"
            accessibilityLabel="Play sentence audio"
            style={styles.playButton}
            disabled={isPlaying}
          >
            <Ionicons
              name={isPlaying ? "hourglass-outline" : "volume-high"}
              size={20}
              color={colors.primary}
            />
          </TouchableOpacity>
        </View>

        <View style={styles.micSection}>
          <RecordButton
            isRecording={isRecording}
            onPress={onToggleRecording}
            style={styles.recordButton}
          />
          <Text style={styles.recordHint}>
            {isRecording ? t("practice_recording") : t("practice_tap_record")}
          </Text>
        </View>

        <View style={styles.performanceCard}>
          <Text style={styles.performanceTitle}>
            {t("practice_your_performance")}
          </Text>
          <Text style={styles.performanceOverall}>{overallLabel}</Text>
          <Text style={styles.performanceDetails}>
            {t("practice_pronunciation")}:{" "}
            <Text style={styles.performanceValue}>
              {pronunciation == null ? "—" : `${pronunciation}%`}
            </Text>
            {"   "}
            {t("practice_fluency")}:{" "}
            <Text style={styles.performanceValue}>
              {fluency == null ? "—" : `${fluency}%`}
            </Text>
          </Text>
        </View>

        <Button
          title={t("practice_feedback_btn")}
          onPress={() => router.push("/(app)/feedback" as any)}
          style={styles.feedbackButton}
        />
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
  instructionCard: {
    backgroundColor: "#FDF2F8",
    borderRadius: 16,
    padding: spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: "#EC4899",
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
    paddingHorizontal: spacing.md,
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.semibold,
    color: colors.text,
    textAlign: "center",
    lineHeight: 32,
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
  recordHint: {
    marginTop: spacing.sm,
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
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
