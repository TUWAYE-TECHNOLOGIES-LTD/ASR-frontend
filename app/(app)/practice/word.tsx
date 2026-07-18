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
    <View style={{ width: "100%", marginBottom: 10 }}>
      <Text style={{ fontSize: 12, color: "#64748B", marginBottom: 4 }}>
        {label}
      </Text>
      <View
        style={{
          height: 8,
          backgroundColor: "#E2E8F0",
          borderRadius: 4,
          overflow: "hidden",
        }}
      >
        <View
          style={{
            height: "100%",
            width: `${value}%` as any,
            backgroundColor: color,
            borderRadius: 4,
          }}
        />
      </View>
      <Text
        style={{
          fontSize: 12,
          fontWeight: "700",
          color: "#1E293B",
          marginTop: 2,
        }}
      >
        {value}%
      </Text>
    </View>
  );
}

type PracticeMode = "list" | "individual" | "guided";
type WordDifficulty = "easy" | "medium" | "hard";

interface Word {
  id: number;
  text: string;
  phonetic: string;
  difficulty: WordDifficulty;
  category: string;
  syllables: number;
  targetPatterns: string[];
  tips: string;
}

// Word library with progression from easy to hard
const WORD_LIBRARY: Word[] = [
  // EASY - 1-2 syllables, common words
  {
    id: 1,
    text: "Hello",
    phonetic: "/həˈloʊ/",
    difficulty: "easy",
    category: "Greetings",
    syllables: 2,
    targetPatterns: ["hello", "helo", "hallo"],
    tips: "Say 'heh-LOW' with stress on the second syllable",
  },
  {
    id: 2,
    text: "Yes",
    phonetic: "/jɛs/",
    difficulty: "easy",
    category: "Common Words",
    syllables: 1,
    targetPatterns: ["yes", "yess", "yeah"],
    tips: "Simple one syllable. Say 'YESS'",
  },
  {
    id: 3,
    text: "Water",
    phonetic: "/ˈw��ːtər/",
    difficulty: "easy",
    category: "Common Objects",
    syllables: 2,
    targetPatterns: ["water", "wata", "waater"],
    tips: "Say 'WAH-ter' clearly",
  },
  {
    id: 4,
    text: "Happy",
    phonetic: "/ˈhæpi/",
    difficulty: "easy",
    category: "Emotions",
    syllables: 2,
    targetPatterns: ["happy", "hapi", "hapy"],
    tips: "Say 'HAP-py' with first syllable stressed",
  },

  // MEDIUM - 2-3 syllables, slightly complex
  {
    id: 5,
    text: "Beautiful",
    phonetic: "/ˈbjuːtɪfəl/",
    difficulty: "medium",
    category: "Descriptive",
    syllables: 3,
    targetPatterns: ["beautiful", "beautifull", "beutiful", "beatiful"],
    tips: "Say 'BYOO-ti-ful' - three syllables",
  },
  {
    id: 6,
    text: "Family",
    phonetic: "/ˈfæməli/",
    difficulty: "medium",
    category: "Relationships",
    syllables: 3,
    targetPatterns: ["family", "famly", "fambly"],
    tips: "Say 'FAM-i-ly' - stress the first syllable",
  },
  {
    id: 7,
    text: "Morning",
    phonetic: "/ˈmɔːrnɪŋ/",
    difficulty: "medium",
    category: "Time",
    syllables: 2,
    targetPatterns: ["morning", "mornin", "mornung"],
    tips: "Say 'MOR-ning' with clear 'R'",
  },
  {
    id: 8,
    text: "Important",
    phonetic: "/ɪmˈpɔːrtənt/",
    difficulty: "medium",
    category: "Descriptive",
    syllables: 3,
    targetPatterns: ["important", "importent", "improtant"],
    tips: "Say 'im-POR-tant' with stress on second syllable",
  },

  // HARD - 3+ syllables, complex pronunciation
  {
    id: 9,
    text: "Comfortable",
    phonetic: "/ˈkʌmftəbəl/",
    difficulty: "hard",
    category: "Descriptive",
    syllables: 3,
    targetPatterns: ["comfortable", "comfterble", "comftable", "comfotable"],
    tips: "Say 'KUM-fter-bl' - 'fort' becomes 'fter'",
  },
  {
    id: 10,
    text: "Vocabulary",
    phonetic: "/voʊˈkæbjəleri/",
    difficulty: "hard",
    category: "Education",
    syllables: 5,
    targetPatterns: ["vocabulary", "vocabular", "vocbulary"],
    tips: "Say 'vo-CAB-yoo-lair-ee' - five syllables",
  },
  {
    id: 11,
    text: "Immediately",
    phonetic: "/ɪˈmiːdiətli/",
    difficulty: "hard",
    category: "Time",
    syllables: 5,
    targetPatterns: ["immediately", "imediately", "immediatly"],
    tips: "Say 'ih-MEE-dee-it-lee' - stress second syllable",
  },
  {
    id: 12,
    text: "Responsibility",
    phonetic: "/rɪˌspɒnsəˈbɪləti/",
    difficulty: "hard",
    category: "Character",
    syllables: 6,
    targetPatterns: ["responsibility", "responsability", "responsibilty"],
    tips: "Say 're-spon-si-BIL-i-ty' - six syllables",
  },
];

export default function WordPracticeScreen() {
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
  } = usePractice("words");

  const handleHearWord = async () => {
    try {
      setPlayingExample(true);
      await synthesizeSpeech(current?.text || "hello");
      setPlayingExample(false);
    } catch (error) {
      console.error("Error playing word:", error);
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
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.push("/(app)/exercise" as any)}
          style={styles.headerIconButton}
        >
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("word_header")}</Text>
        <LanguageToggle />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <SpeakingAvatar state={avatarState} avatarType={avatarType} rectangular style={{ marginBottom: 8 }} />
        {isLoadingContent ? (
          <ActivityIndicator
            color={colors.primary}
            size="large"
            style={{ marginTop: 40 }}
          />
        ) : current ? (
          <>
            <View style={styles.promptCard}>
              <Text style={styles.promptText}>{current.text}</Text>
              {current.translation && (
                <Text style={styles.translationText}>
                  {current.translation}
                </Text>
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

            {/* Hear Word Button */}
            <TouchableOpacity
              onPress={handleHearWord}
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
                    {t("practice_hear_word") || "Hear Word"}
                  </Text>
                </>
              )}
            </TouchableOpacity>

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
                <ScoreBar
                  label={t("practice_pronunciation")}
                  value={score.pronunciation}
                  color="#3B82F6"
                />
                <ScoreBar
                  label={t("practice_fluency")}
                  value={score.fluency}
                  color="#8B5CF6"
                />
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
  promptCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.lg,
    alignItems: "center",
    elevation: 2,
  },
  promptText: {
    fontSize: 36,
    fontWeight: typography.weights.bold,
    color: colors.text,
    marginBottom: 6,
    textAlign: "center",
  },
  translationText: {
    fontSize: 14,
    color: "#64748B",
    marginBottom: 12,
    fontStyle: "italic",
  },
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
