import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import ScreenWrapper from "../../../components/layout/ScreenWrapper";
import RecordButton from "../../../components/audio/RecordButton";
import { colors } from "../../../constants/colors";
import { spacing } from "../../../constants/spacing";
import { typography } from "../../../constants/typography";
import { useLang } from "../../../contexts/LanguageContext";
import { usePractice } from "../../../hooks/usePractice";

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
  const { current, currentIndex, items, isLoadingContent, isRecording, isPlayingRef, isScoring, score, scoreError, playReference, toggleRecording, next, prev } = usePractice("sounds");

  return (
    <ScreenWrapper style={styles.screen}>
      {/* Modals */}
      {practiceMode !== "list" && activeSoundAsExercise && (
        <View style={styles.practiceOverlay}>
          <View style={styles.practiceContainer}>
            {/* Header */}
            <View style={styles.practiceHeader}>
              <TouchableOpacity
                onPress={() => {
                  setActiveSoundIndex(null);
                  setPracticeMode("list");
                  setGuidedSessionActive(false);
                }}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={28} color={colors.text} />
              </TouchableOpacity>
            </View>

            {/* Sound Info */}
            <View style={styles.soundInfo}>
              <View style={styles.soundIconContainer}>
                <Ionicons
                  name={activeSound!.icon as any}
                  size={48}
                  color={colors.primary}
                />
              </View>
              <Text style={styles.soundSymbol}>{activeSound!.symbol}</Text>
              <Text style={styles.soundIPA}>{activeSound!.ipa}</Text>
              <Text style={styles.soundDescription}>
                {activeSound!.description}
              </Text>
              <Text style={styles.soundExample}>
                Example: "{activeSound!.exampleWord}"
              </Text>

              {/* Listen to Example Button */}
              <TouchableOpacity
                onPress={playPronunciation}
                disabled={isSpeaking || isRecording}
                style={[
                  styles.ttsButton,
                  (isSpeaking || isRecording) && styles.ttsButtonDisabled,
                ]}
              >
                <Ionicons
                  name={isSpeaking ? "volume-high" : "play-circle-outline"}
                  size={20}
                  color={
                    isSpeaking || isRecording
                      ? colors.textSecondary
                      : colors.primary
                  }
                />
                <Text
                  style={[
                    styles.ttsButtonText,
                    (isSpeaking || isRecording) && styles.ttsButtonTextDisabled,
                  ]}
                >
                  {isSpeaking ? "Playing..." : t("comm_play_btn")}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Recording Section */}
            <View style={styles.recordingSection}>
              <RecordButton
                isRecording={isRecording}
                onPress={onToggleRecording}
                style={styles.recordButton}
              />
              <Text style={styles.recordHint}>
                {isRecording
                  ? t("practice_recording")
                  : t("practice_tap_record")}
              </Text>

              {/* Play Recording Button */}
              {audioUri && !isRecording && !isProcessing && (
                <TouchableOpacity
                  onPress={playRecording}
                  disabled={isPlayingRecording}
                  style={[
                    styles.playbackButton,
                    isPlayingRecording && styles.playbackButtonDisabled,
                  ]}
                >
                  <Ionicons
                    name={isPlayingRecording ? "volume-high" : "play"}
                    size={18}
                    color={
                      isPlayingRecording ? colors.textSecondary : "#10B981"
                    }
                  />
                  <Text
                    style={[
                      styles.playbackButtonText,
                      isPlayingRecording && styles.playbackButtonTextDisabled,
                    ]}
                  >
                    {isPlayingRecording ? "Playing..." : "Play My Recording"}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {/* ASR Processing/Result */}
            {isProcessing && (
              <View style={styles.processingCard}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={styles.processingText}>
                  Analyzing your pronunciation...
                </Text>
              </View>
            )}

            {transcription &&
              !isProcessing &&
              currentRecordingForSound === null && (
                <View style={styles.resultCard}>
                  <Text style={styles.resultLabel}>You said:</Text>
                  <Text style={styles.resultTranscription}>
                    "{transcription}"
                  </Text>
                  {activeSound && (
                    <View style={styles.scoreDisplay}>
                      <Text style={styles.scoreLabel}>Accuracy:</Text>
                      <Text
                        style={[
                          styles.scoreValue,
                          {
                            color:
                              (soundScores.get(activeSound.id) || 0) >= 70
                                ? "#10B981"
                                : "#F59E0B",
                          },
                        ]}
                      >
                        {soundScores.get(activeSound.id) || 0}%
                      </Text>
                    </View>
                  )}
                </View>
              )}

            {asrError && (
              <View style={[styles.resultCard, styles.errorCard]}>
                <Ionicons name="alert-circle" size={32} color="#EF4444" />
                <Text style={styles.errorText}>{asrError}</Text>
              </View>
            )}

            {/* Action Buttons */}
            <View style={styles.actionButtons}>
              {transcription && !isProcessing && (
                <Button
                  title="Continue"
                  onPress={handleExerciseComplete}
                  style={styles.continueButton}
                />
              )}
              <TouchableOpacity
                onPress={handleExerciseSkip}
                style={styles.skipTextButton}
              >
                <Text style={styles.skipText}>Skip Sound</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      <RestPeriod
        visible={showRestPeriod}
        nextExerciseTitle={nextSound ? `Sound: ${nextSound.symbol}` : ""}
        exerciseNumber={(activeSoundIndex || 0) + 2}
        totalExercises={SOUND_LIBRARY.length}
        onComplete={handleRestComplete}
        onSkip={handleRestComplete}
      />

      <SessionSummary
        visible={showSummary}
        completedExercises={completedSoundObjects}
        totalExercises={SOUND_LIBRARY.length}
        totalDuration={totalDuration}
        onClose={handleSummaryClose}
      />
      {/* Main List View */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push("/(app)/exercise" as any)} style={styles.headerIconButton}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("sound_header")}</Text>
        <View style={styles.headerRightSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.instructionCard}>
          <Text style={styles.instructionTitle}>
            {t("sound_instruction_title")}
          </Text>
          <Text style={styles.instructionText}>
            {t("sound_instruction_text")}
          </Text>
        </View>

        {isLoadingContent ? (
          <ActivityIndicator color={colors.primary} size="large" style={{ marginTop: 40 }} />
        ) : current ? (
          <>
            {/* Prompt card */}
            <View style={styles.promptCard}>
              <Text style={styles.promptText}>{current.display ?? current.text}</Text>
              {current.hint && <Text style={styles.hintText}>{current.hint}</Text>}
              <TouchableOpacity onPress={playReference} style={styles.playButton} disabled={isPlayingRef}>
                {isPlayingRef
                  ? <ActivityIndicator color={colors.primary} size="small" />
                  : <Ionicons name="volume-high" size={22} color={colors.primary} />}
              </TouchableOpacity>
            </View>

            {/* Navigation */}
            <View style={styles.navRow}>
              <TouchableOpacity onPress={prev} style={styles.navBtn}>
                <Ionicons name="chevron-back" size={20} color={colors.primary} />
              </TouchableOpacity>
              <Text style={styles.navLabel}>{currentIndex + 1} / {items.length}</Text>
              <TouchableOpacity onPress={next} style={styles.navBtn}>
                <Ionicons name="chevron-forward" size={20} color={colors.primary} />
              </TouchableOpacity>
            </View>

            {/* Record */}
            <View style={styles.micSection}>
              <RecordButton isRecording={isRecording} onPress={toggleRecording} style={styles.recordButton} />
              <Text style={styles.recordHint}>{isRecording ? t("practice_recording") : t("practice_tap_record")}</Text>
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
                <Text style={styles.performanceTitle}>{t("practice_your_performance")}</Text>
                <Text style={[styles.performanceOverall, { color: score.pronunciation >= 70 ? "#10B981" : "#EF4444" }]}>
                  {score.overall}
                </Text>
                <View style={styles.scoreRow}>
                  <ScoreBar label={t("practice_pronunciation")} value={score.pronunciation} color="#3B82F6" />
                  <ScoreBar label={t("practice_clarity")} value={score.fluency} color="#8B5CF6" />
                </View>
                {score.weak_sounds?.length > 0 && (
                  <View style={styles.weakBox}>
                    <Text style={styles.weakTitle}>Weak sounds detected:</Text>
                    {score.weak_sounds.map((s, i) => (
                      <Text key={i} style={styles.weakItem}>• {s}</Text>
                    ))}
                  </View>
                )}
                <Text style={styles.transcribedText}>You said: "{score.transcription}"</Text>
              </View>
            )}

            {scoreError && <Text style={styles.errorText}>{scoreError}</Text>}
          </>
        ) : null}
      </ScrollView>
    </ScreenWrapper>
  );
}

function ScoreBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={scoreBarStyles.container}>
      <Text style={scoreBarStyles.label}>{label}</Text>
      <View style={scoreBarStyles.track}>
        <View style={[scoreBarStyles.fill, { width: `${value}%` as any, backgroundColor: color }]} />
      </View>
      <Text style={scoreBarStyles.value}>{value}%</Text>
    </View>
  );
}

const scoreBarStyles = StyleSheet.create({
  container: { width: "100%", marginBottom: 10 },
  label: { fontSize: 12, color: "#64748B", marginBottom: 4 },
  track: { height: 8, backgroundColor: "#E2E8F0", borderRadius: 4, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 4 },
  value: { fontSize: 12, fontWeight: "700", color: "#1E293B", marginTop: 2 },
});

const styles = StyleSheet.create({
  screen: { backgroundColor: "#EAF6FF" },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  headerIconButton: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: colors.white },
  headerTitle: { flex: 1, textAlign: "center", fontSize: typography.sizes.lg, fontWeight: typography.weights.semibold, color: colors.text },
  headerRightSpacer: { width: 40, height: 40 },
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.lg },
  instructionCard: { backgroundColor: "#FFF9E6", borderRadius: 16, padding: spacing.md, borderLeftWidth: 4, borderLeftColor: "#F59E0B" },
  instructionTitle: { fontSize: typography.sizes.md, fontWeight: typography.weights.semibold, color: colors.text, marginBottom: spacing.xs },
  instructionText: { fontSize: typography.sizes.sm, color: colors.textSecondary, lineHeight: 20 },
  promptCard: { backgroundColor: colors.white, borderRadius: 16, padding: spacing.lg, alignItems: "center", elevation: 2 },
  promptText: { fontSize: 72, fontWeight: typography.weights.bold, color: colors.primary, marginBottom: 8 },
  hintText: { fontSize: 13, color: "#64748B", marginBottom: 12 },
  playButton: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: "#EAF2FF" },
  navRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 20 },
  navBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: "white", alignItems: "center", justifyContent: "center", elevation: 2 },
  navLabel: { fontSize: 14, fontWeight: "600", color: "#64748B" },
  micSection: { alignItems: "center", paddingVertical: spacing.md },
  recordButton: { width: 110, height: 110, borderRadius: 55 },
  recordHint: { marginTop: spacing.sm, fontSize: typography.sizes.sm, color: colors.textSecondary },
  scoringRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  scoringText: { fontSize: 14, color: "#64748B" },
  performanceCard: { backgroundColor: colors.white, borderRadius: 16, padding: spacing.lg, elevation: 2 },
  performanceTitle: { fontSize: typography.sizes.md, fontWeight: typography.weights.semibold, color: colors.textSecondary, marginBottom: 4, textAlign: "center" },
  performanceOverall: { fontSize: typography.sizes.xl, fontWeight: typography.weights.bold, textAlign: "center", marginBottom: 16 },
  scoreRow: { gap: 4 },
  weakBox: { backgroundColor: "#FEF2F2", borderRadius: 10, padding: 12, marginTop: 12 },
  weakTitle: { fontSize: 13, fontWeight: "700", color: "#EF4444", marginBottom: 4 },
  weakItem: { fontSize: 13, color: "#EF4444" },
  transcribedText: { fontSize: 12, color: "#94A3B8", marginTop: 10, fontStyle: "italic", textAlign: "center" },
  errorText: { fontSize: 13, color: "#EF4444", textAlign: "center" },
});
