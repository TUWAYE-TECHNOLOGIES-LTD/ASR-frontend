import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import ScreenWrapper from "../../../components/layout/ScreenWrapper";
import RecordButton from "../../../components/audio/RecordButton";
import { LanguageToggle } from "../../../components/LanguageToggle";
import SpeakingAvatar, { AvatarState } from "../../../components/therapy/SpeakingAvatar";
import { useAvatarType } from "../../../hooks/useAvatarType";
import { colors } from "../../../constants/colors";
import { spacing } from "../../../constants/spacing";
import { typography } from "../../../constants/typography";
import { useLang } from "../../../contexts/LanguageContext";
import { usePractice } from "../../../hooks/usePractice";
import { synthesizeSpeech } from "../../../services/tts.service";
import { cleanTranscription } from "../../../utils/text-cleanup";

type PracticeMode = "list" | "individual" | "guided";
type SoundDifficulty = "easy" | "medium" | "hard";

interface Sound {
  id: number;
  symbol: string;
  ipa: string;
  description: string;
  difficulty: SoundDifficulty;
  exampleWord: string;
  expectedPatterns: string[]; // Patterns to match in transcription
  icon: string;
}

// Sound library with progression from easy to hard
const SOUND_LIBRARY: Sound[] = [
  {
    id: 1,
    symbol: "/a/",
    ipa: "ɑː",
    description: "Open back vowel (as in 'father')",
    difficulty: "easy",
    exampleWord: "ahhh",
    expectedPatterns: ["a", "ah", "aah", "aaah"],
    icon: "mouth-open",
  },
  {
    id: 2,
    symbol: "/m/",
    ipa: "m",
    description: "Bilabial nasal (lips together)",
    difficulty: "easy",
    exampleWord: "mmm",
    expectedPatterns: ["m", "mm", "mmm", "hm"],
    icon: "musical-note",
  },
  {
    id: 3,
    symbol: "/s/",
    ipa: "s",
    description: "Voiceless alveolar fricative",
    difficulty: "medium",
    exampleWord: "snake",
    expectedPatterns: ["s", "ss", "sss", "se"],
    icon: "bug",
  },
  {
    id: 4,
    symbol: "/f/",
    ipa: "f",
    description: "Voiceless labiodental fricative",
    difficulty: "medium",
    exampleWord: "fan",
    expectedPatterns: ["f", "ff", "fff", "ph"],
    icon: "leaf",
  },
  {
    id: 5,
    symbol: "/th/",
    ipa: "θ",
    description: "Voiceless dental fricative (as in 'think')",
    difficulty: "hard",
    exampleWord: "think",
    expectedPatterns: ["th", "think", "thick"],
    icon: "chatbubble",
  },
  {
    id: 6,
    symbol: "/r/",
    ipa: "r",
    description: "Alveolar approximant",
    difficulty: "hard",
    exampleWord: "red",
    expectedPatterns: ["r", "rr", "rrr", "ar"],
    icon: "ribbon",
  },
  {
    id: 7,
    symbol: "/l/",
    ipa: "l",
    description: "Alveolar lateral approximant",
    difficulty: "medium",
    exampleWord: "light",
    expectedPatterns: ["l", "ll", "la", "el"],
    icon: "bulb",
  },
  {
    id: 8,
    symbol: "/z/",
    ipa: "z",
    description: "Voiced alveolar fricative",
    difficulty: "medium",
    exampleWord: "zebra",
    expectedPatterns: ["z", "zz", "zzz", "ze"],
    icon: "flash",
  },
];

export default function SoundPracticeScreen() {
  const router = useRouter();
  const { t } = useLang();
  const avatarType = useAvatarType();
  const [rating, setRating] = useState(0);
  const [playingExample, setPlayingExample] = useState(false);
  const {
    current,
    currentIndex,
    items,
    isLoadingContent,
    isRecording,
    isPlayingRef,
    isScoring,
    score,
    scoreError,
    playReference,
    toggleRecording,
    next,
    prev,
  } = usePractice("sounds");

  const handleHearSound = async () => {
    try {
      setPlayingExample(true);
      const text = current?.display ?? current?.text ?? current?.exampleWord ?? "a";
      await synthesizeSpeech(text);
      setPlayingExample(false);
    } catch (error) {
      console.error("Error playing sound:", error);
      setPlayingExample(false);
    }
  };

  const avatarState: AvatarState = (() => {
    if (isRecording) return "listening";
    if (isScoring)   return "processing";
    if (playingExample || isPlayingRef) return "talking";
    if (score) {
      if (score.pronunciation >= 80) return "excellent";
      if (score.pronunciation >= 50) return "good";
      return "tryagain";
    }
    return "idle";
  })();

  return (
    <ScreenWrapper style={styles.screen}>
      {/* Main List View */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.push("/(app)/exercise" as any)}
          style={styles.headerIconButton}
        >
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("sound_header")}</Text>
        <LanguageToggle />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <SpeakingAvatar state={avatarState} avatarType={avatarType} rectangular style={{ marginBottom: 8 }} />
        <View style={styles.instructionCard}>
          <Text style={styles.instructionTitle}>
            {t("sound_instruction_title")}
          </Text>
          <Text style={styles.instructionText}>
            {t("sound_instruction_text")}
          </Text>
        </View>

        {isLoadingContent ? (
          <ActivityIndicator
            color={colors.primary}
            size="large"
            style={{ marginTop: 40 }}
          />
        ) : current ? (
          <>
            {/* Prompt card */}
            <View style={styles.promptCard}>
              <Text style={styles.promptText}>
                {current.display ?? current.text}
              </Text>
              {current.hint && (
                <Text style={styles.hintText}>{current.hint}</Text>
              )}
              <TouchableOpacity
                onPress={playReference}
                style={styles.playButton}
                disabled={isPlayingRef}
              >
                {isPlayingRef ? (
                  <ActivityIndicator color={colors.primary} size="small" />
                ) : (
                  <Ionicons
                    name="volume-high"
                    size={22}
                    color={colors.primary}
                  />
                )}
              </TouchableOpacity>
            </View>

            {/* Hear Sound Button */}
            <TouchableOpacity
              onPress={handleHearSound}
              style={styles.hearSoundBtn}
              disabled={playingExample}
            >
              {playingExample ? (
                <ActivityIndicator color={colors.primary} size="small" />
              ) : (
                <>
                  <Ionicons
                    name="volume-high"
                    size={18}
                    color={colors.primary}
                  />
                  <Text style={styles.hearSoundText}>
                    {t("practice_hear_sound") || "Hear Sound"}
                  </Text>
                </>
              )}
            </TouchableOpacity>

            {/* Navigation */}
            <View style={styles.navRow}>
              <TouchableOpacity onPress={prev} style={styles.navBtn}>
                <Ionicons
                  name="chevron-back"
                  size={20}
                  color={colors.primary}
                />
              </TouchableOpacity>
              <Text style={styles.navLabel}>
                {currentIndex + 1} / {items.length}
              </Text>
              <TouchableOpacity onPress={next} style={styles.navBtn}>
                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={colors.primary}
                />
              </TouchableOpacity>
            </View>

            {/* Record */}
            <View style={styles.micSection}>
              <RecordButton
                isRecording={isRecording}
                onPress={toggleRecording}
                style={styles.recordButton}
              />
              <Text style={styles.recordHint}>
                {isRecording
                  ? t("practice_recording")
                  : t("practice_tap_record")}
              </Text>
            </View>

            {/* Scoring */}
            {isScoring && (
              <View style={styles.scoringRow}>
                <ActivityIndicator color={colors.primary} size="small" />
                <Text style={styles.scoringText}>Analysing...</Text>
              </View>
            )}

            {score && !isScoring && (
              <View style={styles.performanceCard}>
                <Text style={styles.performanceTitle}>
                  {t("practice_your_performance")}
                </Text>
                <Text
                  style={[
                    styles.performanceOverall,
                    {
                      color: score.pronunciation >= 70 ? "#10B981" : "#EF4444",
                    },
                  ]}
                >
                  {score.overall}
                </Text>
                <View style={styles.scoreRow}>
                  <ScoreBar
                    label={t("practice_pronunciation")}
                    value={score.pronunciation}
                    color="#3B82F6"
                  />
                  <ScoreBar
                    label={t("practice_clarity")}
                    value={score.fluency}
                    color="#8B5CF6"
                  />
                </View>
                {score.weak_sounds?.length > 0 && (
                  <View style={styles.weakBox}>
                    <Text style={styles.weakTitle}>Weak sounds detected:</Text>
                    {score.weak_sounds.map((s, i) => (
                      <Text key={i} style={styles.weakItem}>
                        • {s}
                      </Text>
                    ))}
                  </View>
                )}
                <Text style={styles.transcribedText}>
                  You said: "{cleanTranscription(score.transcription)}"
                </Text>

                {/* Star Rating */}
                <View style={styles.ratingContainer}>
                  <Text style={styles.ratingLabel}>
                    {t("practice_rate_attempt") || "Rate this attempt:"}
                  </Text>
                  <View style={styles.starsRow}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <TouchableOpacity
                        key={star}
                        onPress={() => setRating(star)}
                        style={styles.starButton}
                      >
                        <Ionicons
                          name={rating >= star ? "star" : "star-outline"}
                          size={28}
                          color={rating >= star ? "#FFD700" : colors.border}
                        />
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </View>
            )}

            {scoreError && <Text style={styles.errorText}>{scoreError}</Text>}
          </>
        ) : null}
      </ScrollView>
    </ScreenWrapper>
  );
}

function ScoreBar({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <View style={scoreBarStyles.container}>
      <Text style={scoreBarStyles.label}>{label}</Text>
      <View style={scoreBarStyles.track}>
        <View
          style={[
            scoreBarStyles.fill,
            { width: `${value}%` as any, backgroundColor: color },
          ]}
        />
      </View>
      <Text style={scoreBarStyles.value}>{value}%</Text>
    </View>
  );
}

const scoreBarStyles = StyleSheet.create({
  container: { width: "100%", marginBottom: 10 },
  label: { fontSize: 12, color: "#64748B", marginBottom: 4 },
  track: {
    height: 8,
    backgroundColor: "#E2E8F0",
    borderRadius: 4,
    overflow: "hidden",
  },
  fill: { height: "100%", borderRadius: 4 },
  value: { fontSize: 12, fontWeight: "700", color: "#1E293B", marginTop: 2 },
});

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
    backgroundColor: "#FFF9E6",
    borderRadius: 16,
    padding: spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: "#F59E0B",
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
    padding: spacing.lg,
    alignItems: "center",
    elevation: 2,
  },
  promptText: {
    fontSize: 72,
    fontWeight: typography.weights.bold,
    color: colors.primary,
    marginBottom: 8,
  },
  hintText: { fontSize: 13, color: "#64748B", marginBottom: 12 },
  playButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EAF2FF",
  },
  navRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 20,
  },
  navBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "white",
    alignItems: "center",
    justifyContent: "center",
    elevation: 2,
  },
  navLabel: { fontSize: 14, fontWeight: "600", color: "#64748B" },
  micSection: { alignItems: "center", paddingVertical: spacing.md },
  recordButton: { width: 110, height: 110, borderRadius: 55 },
  recordHint: {
    marginTop: spacing.sm,
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
  },
  scoringRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  scoringText: { fontSize: 14, color: "#64748B" },
  performanceCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.lg,
    elevation: 2,
  },
  performanceTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    color: colors.textSecondary,
    marginBottom: 4,
    textAlign: "center",
  },
  performanceOverall: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    textAlign: "center",
    marginBottom: 16,
  },
  scoreRow: { gap: 4 },
  weakBox: {
    backgroundColor: "#FEF2F2",
    borderRadius: 10,
    padding: 12,
    marginTop: 12,
  },
  weakTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#EF4444",
    marginBottom: 4,
  },
  weakItem: { fontSize: 13, color: "#EF4444" },
  transcribedText: {
    fontSize: 12,
    color: "#94A3B8",
    marginTop: 10,
    fontStyle: "italic",
    textAlign: "center",
  },
  hearSoundBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#E0F2FE",
    borderRadius: 12,
    paddingVertical: 12,
    gap: 8,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  hearSoundText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.primary,
  },
  ratingContainer: {
    marginTop: 16,
    alignItems: "center",
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
  },
  ratingLabel: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.text,
    marginBottom: 8,
  },
  starsRow: {
    flexDirection: "row",
    gap: 8,
  },
  starButton: {
    padding: 4,
  },
  errorText: { fontSize: 13, color: "#EF4444", textAlign: "center" },
});
