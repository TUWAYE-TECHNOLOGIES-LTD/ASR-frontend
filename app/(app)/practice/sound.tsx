import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import * as Speech from "expo-speech";
import { Audio } from "expo-audio";

import RecordButton from "../../../components/audio/RecordButton";
import ScreenWrapper from "../../../components/layout/ScreenWrapper";
import ExerciseTimerModal from "../../../components/practice/ExerciseTimerModal";
import RestPeriod from "../../../components/practice/RestPeriod";
import SessionSummary from "../../../components/practice/SessionSummary";
import PromptText from "../../../components/practice/PromptText";
import Button from "../../../components/ui/Button";
import { colors } from "../../../constants/colors";
import { spacing } from "../../../constants/spacing";
import { typography } from "../../../constants/typography";
import { useAudioRecorder } from "../../../hooks/useAudioRecorder";
import { useASR } from "../../../hooks/useASR";
import { saveSession } from "../../../utils/therapy-sessions";
import { useLang } from "../../../contexts/LanguageContext";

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
  const { isRecording, startRecording, stopRecording, audioUri } =
    useAudioRecorder();
  const {
    isProcessing,
    result: transcription,
    error: asrError,
    processAudio,
    reset: resetASR,
  } = useASR();

  // Practice state
  const [practiceMode, setPracticeMode] = useState<PracticeMode>("list");
  const [activeSoundIndex, setActiveSoundIndex] = useState<number | null>(null);
  const [completedSounds, setCompletedSounds] = useState<number[]>([]);
  const [soundScores, setSoundScores] = useState<Map<number, number>>(
    new Map(),
  );
  const [sessionStartTime, setSessionStartTime] = useState(Date.now());

  // Modal states
  const [showRestPeriod, setShowRestPeriod] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [guidedSessionActive, setGuidedSessionActive] = useState(false);

  // Current sound being practiced
  const [currentRecordingForSound, setCurrentRecordingForSound] = useState<
    number | null
  >(null);

  // Audio playback states
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [playbackSound, setPlaybackSound] = useState<Audio.Sound | null>(null);
  const [isPlayingRecording, setIsPlayingRecording] = useState(false);

  // Format sound objects for modals (convert to Exercise format)
  const activeSound =
    activeSoundIndex !== null ? SOUND_LIBRARY[activeSoundIndex] : null;
  const activeSoundAsExercise = activeSound
    ? {
        id: activeSound.id,
        title: `Sound: ${activeSound.symbol}`,
        description: activeSound.description,
        duration: "30 seconds",
        icon: activeSound.icon as any,
      }
    : null;

  const nextSound =
    activeSoundIndex !== null && activeSoundIndex < SOUND_LIBRARY.length - 1
      ? SOUND_LIBRARY[activeSoundIndex + 1]
      : null;

  // Calculate score based on transcription match
  const calculateScore = useCallback(
    (soundId: number, transcription: string): number => {
      const sound = SOUND_LIBRARY.find((s) => s.id === soundId);
      if (!sound || !transcription) return 0;

      const normalizedTranscription = transcription.toLowerCase().trim();

      // Exact match with any expected pattern
      for (const pattern of sound.expectedPatterns) {
        if (normalizedTranscription === pattern.toLowerCase()) {
          return 100;
        }
      }

      // Contains expected pattern
      for (const pattern of sound.expectedPatterns) {
        if (normalizedTranscription.includes(pattern.toLowerCase())) {
          return 85;
        }
      }

      // Partial match (similar phonetically)
      const firstChar = sound.expectedPatterns[0][0].toLowerCase();
      if (normalizedTranscription.startsWith(firstChar)) {
        return 70;
      }

      // Wrong sound
      return 45;
    },
    [],
  );

  // Handle ASR result
  useEffect(() => {
    if (transcription && currentRecordingForSound !== null) {
      const score = calculateScore(currentRecordingForSound, transcription);
      setSoundScores((prev) =>
        new Map(prev).set(currentRecordingForSound, score),
      );

      // Mark as completed
      if (!completedSounds.includes(currentRecordingForSound)) {
        setCompletedSounds((prev) => [...prev, currentRecordingForSound]);
      }

      setCurrentRecordingForSound(null);
    }
  }, [
    transcription,
    currentRecordingForSound,
    calculateScore,
    completedSounds,
  ]);

  // Cleanup playback sound on unmount
  useEffect(() => {
    return () => {
      if (playbackSound) {
        playbackSound.unloadAsync();
      }
    };
  }, [playbackSound]);

  // Play TTS pronunciation of the sound
  const playPronunciation = useCallback(async () => {
    if (!activeSound || isSpeaking) return;

    setIsSpeaking(true);
    try {
      // Use the example word for TTS
      const textToSpeak = activeSound.exampleWord;

      await Speech.speak(textToSpeak, {
        language: "en-US",
        pitch: 1.0,
        rate: 0.75, // Slower for clarity
        onDone: () => setIsSpeaking(false),
        onStopped: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false),
      });
    } catch (error) {
      console.error("TTS error:", error);
      setIsSpeaking(false);
    }
  }, [activeSound, isSpeaking]);

  // Play user's recording
  const playRecording = useCallback(async () => {
    if (!audioUri || isPlayingRecording) return;

    try {
      setIsPlayingRecording(true);

      // Unload previous sound if exists
      if (playbackSound) {
        await playbackSound.unloadAsync();
      }

      // Load and play the recording
      const { sound } = await Audio.Sound.createAsync(
        { uri: audioUri },
        { shouldPlay: true },
      );

      setPlaybackSound(sound);

      // Set status listener for when playback finishes
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          setIsPlayingRecording(false);
        }
      });
    } catch (error) {
      console.error("Playback error:", error);
      setIsPlayingRecording(false);
    }
  }, [audioUri, playbackSound, isPlayingRecording]);

  // Individual practice mode
  const startIndividualPractice = useCallback(
    (soundId: number) => {
      const index = SOUND_LIBRARY.findIndex((s) => s.id === soundId);
      setActiveSoundIndex(index);
      setPracticeMode("individual");
      resetASR();
    },
    [resetASR],
  );

  // Guided session mode
  const startGuidedSession = useCallback(() => {
    setSessionStartTime(Date.now());
    setCompletedSounds([]);
    setSoundScores(new Map());
    setActiveSoundIndex(0);
    setPracticeMode("guided");
    setGuidedSessionActive(true);
    resetASR();
  }, [resetASR]);

  // Handle recording toggle
  const onToggleRecording = useCallback(async () => {
    if (isRecording) {
      await stopRecording();
      // audioUri will be updated automatically by the hook
      // We'll process it in a useEffect when audioUri changes
      return;
    }

    resetASR();
    await startRecording();
  }, [isRecording, startRecording, stopRecording, resetASR]);

  // Process audio when audioUri is set after recording
  useEffect(() => {
    if (audioUri && activeSoundIndex !== null && !isRecording) {
      const soundId = SOUND_LIBRARY[activeSoundIndex].id;
      setCurrentRecordingForSound(soundId);
      processAudio(audioUri);
    }
  }, [audioUri, activeSoundIndex, isRecording, processAudio]);

  const handleExerciseComplete = useCallback(() => {
    if (activeSoundIndex === null) return;

    if (practiceMode === "individual") {
      setActiveSoundIndex(null);
      setPracticeMode("list");
    } else if (practiceMode === "guided") {
      if (activeSoundIndex < SOUND_LIBRARY.length - 1) {
        setActiveSoundIndex(null);
        setShowRestPeriod(true);
      } else {
        finishGuidedSession();
      }
    }
  }, [activeSoundIndex, practiceMode]);

  const handleExerciseSkip = useCallback(() => {
    if (practiceMode === "individual") {
      setActiveSoundIndex(null);
      setPracticeMode("list");
    } else if (practiceMode === "guided") {
      if (
        activeSoundIndex !== null &&
        activeSoundIndex < SOUND_LIBRARY.length - 1
      ) {
        setActiveSoundIndex(null);
        setShowRestPeriod(true);
      } else {
        finishGuidedSession();
      }
    }
  }, [practiceMode, activeSoundIndex]);

  const handleRestComplete = useCallback(() => {
    setShowRestPeriod(false);
    if (activeSoundIndex !== null) {
      setActiveSoundIndex(activeSoundIndex + 1);
    }
  }, [activeSoundIndex]);

  const finishGuidedSession = useCallback(() => {
    setGuidedSessionActive(false);
    setActiveSoundIndex(null);
    setPracticeMode("list");
    setShowSummary(true);
  }, []);

  const handleSummaryClose = useCallback(async () => {
    setShowSummary(false);
    await handleSaveAndContinue();
  }, []);

  const handleSaveAndContinue = useCallback(async () => {
    if (completedSounds.length > 0) {
      const duration = Math.floor((Date.now() - sessionStartTime) / 1000);
      const avgScore =
        Array.from(soundScores.values()).reduce((a, b) => a + b, 0) /
          soundScores.size || 0;
      const completedSoundsList = SOUND_LIBRARY.filter((s) =>
        completedSounds.includes(s.id),
      )
        .map((s) => `${s.symbol} (${soundScores.get(s.id) || 0}%)`)
        .join(", ");

      await saveSession({
        exerciseType: "sound",
        exerciseName: "Sound Practice",
        date: new Date().toISOString(),
        duration,
        score: Math.round(avgScore),
        transcription: `Completed: ${completedSoundsList}`,
        completed: true,
      });
    }

    router.push("/(app)/feedback" as any);
  }, [completedSounds, sessionStartTime, soundScores, router]);

  const handleBack = useCallback(async () => {
    if (completedSounds.length > 0) {
      const duration = Math.floor((Date.now() - sessionStartTime) / 1000);
      const avgScore =
        Array.from(soundScores.values()).reduce((a, b) => a + b, 0) /
          soundScores.size || 0;
      const completedSoundsList = SOUND_LIBRARY.filter((s) =>
        completedSounds.includes(s.id),
      )
        .map((s) => `${s.symbol} (${soundScores.get(s.id) || 0}%)`)
        .join(", ");

      await saveSession({
        exerciseType: "sound",
        exerciseName: "Sound Practice",
        date: new Date().toISOString(),
        duration,
        score: Math.round(avgScore),
        transcription: `Completed: ${completedSoundsList}`,
        completed: true,
      });
    }

    router.push("/(app)/exercise" as any);
  }, [completedSounds, sessionStartTime, soundScores, router]);

  const completedSoundObjects = SOUND_LIBRARY.filter((s) =>
    completedSounds.includes(s.id),
  ).map((s) => ({
    id: s.id,
    title: `Sound: ${s.symbol}`,
    description: s.description,
    duration: "30 seconds",
    icon: s.icon as any,
  }));

  const totalDuration = Math.floor((Date.now() - sessionStartTime) / 1000);
  const progress = Math.round(
    (completedSounds.length / SOUND_LIBRARY.length) * 100,
  );

  const getDifficultyColor = (difficulty: SoundDifficulty) => {
    switch (difficulty) {
      case "easy":
        return "#10B981";
      case "medium":
        return "#F59E0B";
      case "hard":
        return "#EF4444";
    }
  };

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
        <TouchableOpacity
          onPress={handleBack}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={10}
          style={styles.headerIconButton}
        >
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("sound_header")}</Text>
        <View style={styles.headerRightSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Instruction Card */}
        <View style={styles.instructionCard}>
          <Text style={styles.instructionTitle}>
            {t("sound_instruction_title")}
          </Text>
          <Text style={styles.instructionText}>
            {t("sound_instruction_text")}
          </Text>
        </View>

        {/* Guided Session CTA */}
        <TouchableOpacity
          style={styles.guidedSessionCard}
          onPress={startGuidedSession}
          activeOpacity={0.9}
          disabled={guidedSessionActive}
        >
          <View style={styles.guidedSessionContent}>
            <View style={styles.guidedSessionIconBox}>
              <Ionicons name="play-circle" size={40} color={colors.white} />
            </View>
            <View style={styles.guidedSessionText}>
              <Text style={styles.guidedSessionTitle}>
                {t("therapy_start")}
              </Text>
              <Text style={styles.guidedSessionSubtitle}>
                Complete all {SOUND_LIBRARY.length} sounds • ~
                {SOUND_LIBRARY.length * 0.5} min
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color={colors.white} />
          </View>
        </TouchableOpacity>

        {/* Progress Card */}
        <View style={styles.progressCard}>
          <Text style={styles.progressTitle}>
            {t("practice_your_performance")}
          </Text>
          <View style={styles.progressBarContainer}>
            <View style={[styles.progressBar, { width: `${progress}%` }]} />
          </View>
          <Text style={styles.progressText}>
            {completedSounds.length} {t("practice_your_performance")}{" "}
            {SOUND_LIBRARY.length} sounds completed ({progress}%)
          </Text>
        </View>

        {/* Sounds List */}
        <View style={styles.soundsList}>
          <Text style={styles.sectionTitle}>{t("sound_header")}</Text>
          {SOUND_LIBRARY.map((sound) => {
            const isCompleted = completedSounds.includes(sound.id);
            const score = soundScores.get(sound.id);
            return (
              <View
                key={sound.id}
                style={[
                  styles.soundCard,
                  isCompleted && styles.soundCardCompleted,
                ]}
              >
                <View style={styles.soundCardLeft}>
                  <View style={styles.soundCardIconBox}>
                    <Ionicons
                      name={sound.icon as any}
                      size={28}
                      color={isCompleted ? "#10B981" : colors.primary}
                    />
                  </View>
                  <View style={styles.soundCardContent}>
                    <View style={styles.soundCardTitleRow}>
                      <Text style={styles.soundCardSymbol}>{sound.symbol}</Text>
                      <View
                        style={[
                          styles.difficultyBadge,
                          {
                            backgroundColor: `${getDifficultyColor(sound.difficulty)}20`,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.difficultyText,
                            { color: getDifficultyColor(sound.difficulty) },
                          ]}
                        >
                          {sound.difficulty}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.soundCardDescription}>
                      {sound.description}
                    </Text>
                    <Text style={styles.soundCardExample}>
                      Example: "{sound.exampleWord}"
                    </Text>
                    {isCompleted && score !== undefined && (
                      <Text style={styles.soundCardScore}>
                        {t("practice_clarity")}: {score}%
                      </Text>
                    )}
                  </View>
                </View>
                {isCompleted ? (
                  <View style={styles.completedBadge}>
                    <Ionicons
                      name="checkmark-circle"
                      size={28}
                      color="#10B981"
                    />
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.startButton}
                    onPress={() => startIndividualPractice(sound.id)}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="play" size={18} color={colors.white} />
                    <Text style={styles.startButtonText}>
                      {t("comm_confirm")}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })}
        </View>

        {/* Complete Session Button */}
        <Button
          title={t("practice_complete_btn")}
          onPress={handleSaveAndContinue}
          style={styles.completeButton}
          disabled={completedSounds.length === 0}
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
  guidedSessionCard: {
    backgroundColor: colors.primary,
    borderRadius: 20,
    padding: spacing.lg,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 5,
  },
  guidedSessionContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  guidedSessionIconBox: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  guidedSessionText: {
    flex: 1,
  },
  guidedSessionTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.white,
    marginBottom: 4,
  },
  guidedSessionSubtitle: {
    fontSize: typography.sizes.sm,
    color: "rgba(255, 255, 255, 0.9)",
  },
  progressCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.lg,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 2,
  },
  progressTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  progressBarContainer: {
    height: 10,
    backgroundColor: "#E2E8F0",
    borderRadius: 5,
    overflow: "hidden",
    marginBottom: spacing.xs,
  },
  progressBar: {
    height: "100%",
    backgroundColor: "#10B981",
    borderRadius: 5,
  },
  progressText: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
  },
  sectionTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  soundsList: {
    gap: spacing.md,
  },
  soundCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 2,
  },
  soundCardCompleted: {
    backgroundColor: "#F0FDF4",
    borderWidth: 1,
    borderColor: "#10B981",
  },
  soundCardLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  soundCardIconBox: {
    width: 50,
    height: 50,
    borderRadius: 12,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing.md,
  },
  soundCardContent: {
    flex: 1,
  },
  soundCardTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    marginBottom: 4,
  },
  soundCardSymbol: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.text,
  },
  difficultyBadge: {
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: 8,
  },
  difficultyText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    textTransform: "capitalize",
  },
  soundCardDescription: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    lineHeight: 18,
    marginBottom: 4,
  },
  soundCardExample: {
    fontSize: typography.sizes.xs,
    color: colors.primary,
    fontStyle: "italic",
  },
  soundCardScore: {
    fontSize: typography.sizes.xs,
    color: "#10B981",
    fontWeight: typography.weights.semibold,
    marginTop: 4,
  },
  completedBadge: {
    marginLeft: spacing.sm,
  },
  startButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 20,
    gap: 4,
    marginLeft: spacing.sm,
  },
  startButtonText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.white,
  },
  completeButton: {
    marginTop: spacing.sm,
  },
  // Practice Overlay Styles
  practiceOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.9)",
    zIndex: 1000,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.lg,
  },
  practiceContainer: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: colors.white,
    borderRadius: 24,
    padding: spacing.xl,
  },
  practiceHeader: {
    alignItems: "flex-end",
    marginBottom: spacing.md,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  soundInfo: {
    alignItems: "center",
    marginBottom: spacing.xl,
  },
  soundIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
  },
  soundSymbol: {
    fontSize: 48,
    fontWeight: typography.weights.bold,
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  soundIPA: {
    fontSize: typography.sizes.lg,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  soundDescription: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    textAlign: "center",
    marginBottom: spacing.xs,
  },
  soundExample: {
    fontSize: typography.sizes.sm,
    color: colors.primary,
    fontStyle: "italic",
  },
  recordingSection: {
    alignItems: "center",
    marginBottom: spacing.lg,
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
  ttsButton: {
    marginTop: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    backgroundColor: "#EFF6FF",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  ttsButtonDisabled: {
    backgroundColor: "#F3F4F6",
    borderColor: colors.textSecondary,
  },
  ttsButtonText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.medium,
    color: colors.primary,
  },
  ttsButtonTextDisabled: {
    color: colors.textSecondary,
  },
  playbackButton: {
    marginTop: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    backgroundColor: "#F0FDF4",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#10B981",
  },
  playbackButtonDisabled: {
    backgroundColor: "#F3F4F6",
    borderColor: colors.textSecondary,
  },
  playbackButtonText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.medium,
    color: "#10B981",
  },
  playbackButtonTextDisabled: {
    color: colors.textSecondary,
  },
  processingCard: {
    backgroundColor: "#EFF6FF",
    borderRadius: 16,
    padding: spacing.lg,
    alignItems: "center",
    marginBottom: spacing.md,
  },
  processingText: {
    marginTop: spacing.sm,
    fontSize: typography.sizes.sm,
    color: colors.primary,
  },
  resultCard: {
    backgroundColor: "#F0FDF4",
    borderRadius: 16,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: "#10B981",
  },
  resultLabel: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  resultTranscription: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.semibold,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  scoreDisplay: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  scoreLabel: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
  },
  scoreValue: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
  },
  errorCard: {
    backgroundColor: "#FEF2F2",
    borderColor: "#EF4444",
    alignItems: "center",
  },
  errorText: {
    fontSize: typography.sizes.sm,
    color: "#EF4444",
    textAlign: "center",
    marginTop: spacing.xs,
  },
  actionButtons: {
    gap: spacing.sm,
  },
  continueButton: {
    width: "100%",
  },
  skipTextButton: {
    paddingVertical: spacing.sm,
    alignItems: "center",
  },
  skipText: {
    fontSize: typography.sizes.md,
    color: colors.textSecondary,
  },
});
