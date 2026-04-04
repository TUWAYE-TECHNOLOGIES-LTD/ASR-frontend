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
  const [activeWordIndex, setActiveWordIndex] = useState<number | null>(null);
  const [completedWords, setCompletedWords] = useState<number[]>([]);
  const [wordScores, setWordScores] = useState<Map<number, number>>(new Map());
  const [sessionStartTime, setSessionStartTime] = useState(Date.now());

  // Modal states
  const [showRestPeriod, setShowRestPeriod] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [guidedSessionActive, setGuidedSessionActive] = useState(false);

  // Current word being practiced
  const [currentRecordingForWord, setCurrentRecordingForWord] = useState<
    number | null
  >(null);

  // Audio playback states
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [playbackSound, setPlaybackSound] = useState<Audio.Sound | null>(null);
  const [isPlayingRecording, setIsPlayingRecording] = useState(false);

  const activeWord =
    activeWordIndex !== null ? WORD_LIBRARY[activeWordIndex] : null;
  const nextWord =
    activeWordIndex !== null && activeWordIndex < WORD_LIBRARY.length - 1
      ? WORD_LIBRARY[activeWordIndex + 1]
      : null;

  // Calculate score based on transcription match
  const calculateScore = useCallback(
    (wordId: number, transcription: string): number => {
      const word = WORD_LIBRARY.find((w) => w.id === wordId);
      if (!word || !transcription) return 0;

      const normalizedTranscription = transcription.toLowerCase().trim();

      // Exact match with target word
      if (normalizedTranscription === word.text.toLowerCase()) {
        return 100;
      }

      // Match with any target pattern
      for (const pattern of word.targetPatterns) {
        if (normalizedTranscription === pattern.toLowerCase()) {
          return 95;
        }
      }

      // Contains the word
      if (normalizedTranscription.includes(word.text.toLowerCase())) {
        return 85;
      }

      // Partial match (starts with or similar)
      const wordLower = word.text.toLowerCase();
      if (normalizedTranscription.startsWith(wordLower.substring(0, 3))) {
        return 70;
      }

      // Wrong word
      return 50;
    },
    [],
  );

  // Handle ASR result
  useEffect(() => {
    if (transcription && currentRecordingForWord !== null) {
      const score = calculateScore(currentRecordingForWord, transcription);
      setWordScores((prev) =>
        new Map(prev).set(currentRecordingForWord, score),
      );

      // Mark as completed
      if (!completedWords.includes(currentRecordingForWord)) {
        setCompletedWords((prev) => [...prev, currentRecordingForWord]);
      }

      setCurrentRecordingForWord(null);
    }
  }, [transcription, currentRecordingForWord, calculateScore, completedWords]);

  // Cleanup playback sound on unmount
  useEffect(() => {
    return () => {
      if (playbackSound) {
        playbackSound.unloadAsync();
      }
    };
  }, [playbackSound]);

  // Play TTS pronunciation of the word
  const playPronunciation = useCallback(async () => {
    if (!activeWord || isSpeaking) return;

    setIsSpeaking(true);
    try {
      await Speech.speak(activeWord.text, {
        language: "en-US",
        pitch: 1.0,
        rate: 0.75,
        onDone: () => setIsSpeaking(false),
        onStopped: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false),
      });
    } catch (error) {
      console.error("TTS error:", error);
      setIsSpeaking(false);
    }
  }, [activeWord, isSpeaking]);

  // Play user's recording
  const playRecording = useCallback(async () => {
    if (!audioUri || isPlayingRecording) return;

    try {
      setIsPlayingRecording(true);

      if (playbackSound) {
        await playbackSound.unloadAsync();
      }

      const { sound } = await Audio.Sound.createAsync(
        { uri: audioUri },
        { shouldPlay: true },
      );

      setPlaybackSound(sound);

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
    (wordId: number) => {
      const index = WORD_LIBRARY.findIndex((w) => w.id === wordId);
      setActiveWordIndex(index);
      setPracticeMode("individual");
      resetASR();
    },
    [resetASR],
  );

  // Guided session mode
  const startGuidedSession = useCallback(() => {
    setSessionStartTime(Date.now());
    setCompletedWords([]);
    setWordScores(new Map());
    setActiveWordIndex(0);
    setPracticeMode("guided");
    setGuidedSessionActive(true);
    resetASR();
  }, [resetASR]);

  // Handle recording toggle
  const onToggleRecording = useCallback(async () => {
    if (isRecording) {
      await stopRecording();
      return;
    }

    resetASR();
    await startRecording();
  }, [isRecording, startRecording, stopRecording, resetASR]);

  // Process audio when audioUri is set after recording
  useEffect(() => {
    if (audioUri && activeWordIndex !== null && !isRecording) {
      const wordId = WORD_LIBRARY[activeWordIndex].id;
      setCurrentRecordingForWord(wordId);
      processAudio(audioUri);
    }
  }, [audioUri, activeWordIndex, isRecording, processAudio]);

  const handleExerciseComplete = useCallback(() => {
    if (activeWordIndex === null) return;

    if (practiceMode === "individual") {
      setActiveWordIndex(null);
      setPracticeMode("list");
    } else if (practiceMode === "guided") {
      if (activeWordIndex < WORD_LIBRARY.length - 1) {
        setActiveWordIndex(null);
        setShowRestPeriod(true);
      } else {
        finishGuidedSession();
      }
    }
  }, [activeWordIndex, practiceMode]);

  const handleExerciseSkip = useCallback(() => {
    if (practiceMode === "individual") {
      setActiveWordIndex(null);
      setPracticeMode("list");
    } else if (practiceMode === "guided") {
      if (
        activeWordIndex !== null &&
        activeWordIndex < WORD_LIBRARY.length - 1
      ) {
        setActiveWordIndex(null);
        setShowRestPeriod(true);
      } else {
        finishGuidedSession();
      }
    }
  }, [practiceMode, activeWordIndex]);

  const handleRestComplete = useCallback(() => {
    setShowRestPeriod(false);
    if (activeWordIndex !== null) {
      setActiveWordIndex(activeWordIndex + 1);
    }
  }, [activeWordIndex]);

  const finishGuidedSession = useCallback(() => {
    setGuidedSessionActive(false);
    setActiveWordIndex(null);
    setPracticeMode("list");
    setShowSummary(true);
  }, []);

  const handleSummaryClose = useCallback(async () => {
    setShowSummary(false);
    await handleSaveSession();
  }, []);

  const handleSaveSession = useCallback(async () => {
    if (completedWords.length === 0) return;

    const duration = Math.floor((Date.now() - sessionStartTime) / 1000);
    const avgScore =
      Array.from(wordScores.values()).reduce((a, b) => a + b, 0) /
        wordScores.size || 0;

    await saveSession({
      exerciseType: "word",
      exerciseName: `Word Practice (${completedWords.length} words)`,
      date: new Date().toISOString(),
      duration,
      score: Math.round(avgScore),
      transcription: completedWords
        .map((id) => WORD_LIBRARY.find((w) => w.id === id)?.text)
        .join(", "),
      completed: true,
    });
  }, [completedWords, sessionStartTime, wordScores]);

  const completedWordObjects = useMemo(() => {
    return completedWords
      .map((id) => {
        const word = WORD_LIBRARY.find((w) => w.id === id);
        if (!word) return null;
        return {
          id: word.id.toString(),
          title: word.text,
          description: `${word.category} • ${word.syllables} syllable${word.syllables > 1 ? "s" : ""}`,
          duration: 0,
          icon: "text" as any,
          score: wordScores.get(word.id),
        };
      })
      .filter(Boolean) as any[];
  }, [completedWords, wordScores]);

  const getDifficultyColor = (difficulty: WordDifficulty): string => {
    switch (difficulty) {
      case "easy":
        return "#10B981";
      case "medium":
        return "#F59E0B";
      case "hard":
        return "#EF4444";
    }
  };

  const handleBack = useCallback(async () => {
    await handleSaveSession();
    router.push("/(app)/exercise" as any);
  }, [handleSaveSession, router]);

  return (
    <ScreenWrapper style={styles.screen}>
      {/* INDIVIDUAL/GUIDED PRACTICE OVERLAY */}
      {practiceMode !== "list" && activeWord && (
        <View style={styles.practiceOverlay}>
          <View style={styles.practiceContainer}>
            {/* Header */}
            <View style={styles.practiceHeader}>
              <TouchableOpacity
                onPress={() => {
                  setActiveWordIndex(null);
                  setPracticeMode("list");
                  setGuidedSessionActive(false);
                }}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={28} color={colors.text} />
              </TouchableOpacity>
            </View>

            {/* Word Display */}
            <View style={styles.wordDisplay}>
              <View style={styles.wordIconContainer}>
                <Ionicons name="text" size={36} color={colors.primary} />
              </View>
              <Text style={styles.wordText}>{activeWord.text}</Text>
              <Text style={styles.wordPhonetic}>{activeWord.phonetic}</Text>
              <Text style={styles.wordCategory}>
                {activeWord.category} • {activeWord.syllables} syllable
                {activeWord.syllables > 1 ? "s" : ""}
              </Text>
              <View style={styles.tipsCard}>
                <Ionicons
                  name="information-circle"
                  size={20}
                  color={colors.primary}
                />
                <Text style={styles.tipsText}>{activeWord.tips}</Text>
              </View>

              {/* TTS Button */}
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
                  {isSpeaking
                    ? "Playing Example..."
                    : "Listen to Pronunciation"}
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
                  ? "Recording..."
                  : "Tap to record your pronunciation"}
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
              currentRecordingForWord === null && (
                <View style={styles.resultCard}>
                  <Text style={styles.resultLabel}>You said:</Text>
                  <Text style={styles.resultTranscription}>
                    "{transcription}"
                  </Text>
                  {activeWord && (
                    <View style={styles.scoreDisplay}>
                      <Text style={styles.scoreLabel}>Accuracy:</Text>
                      <Text
                        style={[
                          styles.scoreValue,
                          {
                            color:
                              (wordScores.get(activeWord.id) || 0) >= 70
                                ? "#10B981"
                                : "#F59E0B",
                          },
                        ]}
                      >
                        {wordScores.get(activeWord.id) || 0}%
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
                <Text style={styles.skipText}>Skip Word</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      <RestPeriod
        visible={showRestPeriod}
        nextExerciseTitle={nextWord ? `Word: ${nextWord.text}` : ""}
        exerciseNumber={(activeWordIndex || 0) + 2}
        totalExercises={WORD_LIBRARY.length}
        onComplete={handleRestComplete}
        onSkip={handleRestComplete}
      />

      <SessionSummary
        visible={showSummary}
        completedExercises={completedWordObjects}
        onClose={handleSummaryClose}
      />

      {/* LIST VIEW */}
      {practiceMode === "list" && (
        <>
          <View style={styles.header}>
            <TouchableOpacity
              onPress={handleBack}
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
            {/* Instruction Card */}
            <View style={styles.instructionCard}>
              <Text style={styles.instructionTitle}>
                📚 Word Pronunciation Practice
              </Text>
              <Text style={styles.instructionText}>
                Practice pronouncing words clearly. Listen to the example,
                record yourself, and get instant feedback!
              </Text>
            </View>

            {/* Guided Session CTA */}
            {!guidedSessionActive && (
              <TouchableOpacity
                style={styles.guidedSessionCard}
                onPress={startGuidedSession}
              >
                <View style={styles.guidedSessionContent}>
                  <View style={styles.guidedSessionIconBox}>
                    <Ionicons name="star" size={28} color={colors.white} />
                  </View>
                  <View style={styles.guidedSessionText}>
                    <Text style={styles.guidedSessionTitle}>
                      Start Guided Session
                    </Text>
                    <Text style={styles.guidedSessionSubtitle}>
                      Practice all {WORD_LIBRARY.length} words with progress
                      tracking
                    </Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={24}
                    color={colors.white}
                  />
                </View>
              </TouchableOpacity>
            )}

            {/* Progress Card */}
            {completedWords.length > 0 && (
              <View style={styles.progressCard}>
                <Text style={styles.progressTitle}>Your Progress</Text>
                <View style={styles.progressBarContainer}>
                  <View
                    style={[
                      styles.progressBar,
                      {
                        width: `${(completedWords.length / WORD_LIBRARY.length) * 100}%`,
                      },
                    ]}
                  />
                </View>
                <Text style={styles.progressText}>
                  {completedWords.length} of {WORD_LIBRARY.length} words
                  completed
                </Text>
              </View>
            )}

            {/* Word List */}
            <Text style={styles.sectionTitle}>Select a Word</Text>
            <View style={styles.wordsList}>
              {WORD_LIBRARY.map((word) => {
                const isCompleted = completedWords.includes(word.id);
                const score = wordScores.get(word.id);

                return (
                  <TouchableOpacity
                    key={word.id}
                    style={[
                      styles.wordCard,
                      isCompleted && styles.wordCardCompleted,
                    ]}
                    onPress={() => startIndividualPractice(word.id)}
                  >
                    <View style={styles.wordCardLeft}>
                      <View style={styles.wordCardIconBox}>
                        <Ionicons
                          name="text"
                          size={24}
                          color={colors.primary}
                        />
                      </View>
                      <View style={styles.wordCardContent}>
                        <View style={styles.wordCardTitleRow}>
                          <Text style={styles.wordCardText}>{word.text}</Text>
                          <View
                            style={[
                              styles.difficultyBadge,
                              {
                                backgroundColor:
                                  getDifficultyColor(word.difficulty) + "20",
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.difficultyText,
                                { color: getDifficultyColor(word.difficulty) },
                              ]}
                            >
                              {word.difficulty}
                            </Text>
                          </View>
                        </View>
                        <Text style={styles.wordCardPhonetic}>
                          {word.phonetic}
                        </Text>
                        <Text style={styles.wordCardCategory}>
                          {word.category} • {word.syllables} syl
                        </Text>
                        {isCompleted && score !== undefined && (
                          <Text style={styles.wordCardScore}>
                            Score: {score}%
                          </Text>
                        )}
                      </View>
                    </View>
                    {isCompleted ? (
                      <Ionicons
                        name="checkmark-circle"
                        size={28}
                        color="#10B981"
                        style={styles.completedBadge}
                      />
                    ) : (
                      <View style={styles.startButton}>
                        <Text style={styles.startButtonText}>Practice</Text>
                        <Ionicons
                          name="chevron-forward"
                          size={16}
                          color={colors.white}
                        />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>
        </>
      )}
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
  wordsList: {
    gap: spacing.md,
  },
  wordCard: {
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
  wordCardCompleted: {
    backgroundColor: "#F0FDF4",
    borderWidth: 1,
    borderColor: "#10B981",
  },
  wordCardLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  wordCardIconBox: {
    width: 50,
    height: 50,
    borderRadius: 12,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing.md,
  },
  wordCardContent: {
    flex: 1,
  },
  wordCardTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    marginBottom: 4,
  },
  wordCardText: {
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
  wordCardPhonetic: {
    fontSize: typography.sizes.sm,
    color: colors.primary,
    marginBottom: 2,
  },
  wordCardCategory: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
  },
  wordCardScore: {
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

  // Practice Overlay Styles
  practiceOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.white,
    zIndex: 1000,
  },
  practiceContainer: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
  practiceHeader: {
    flexDirection: "row",
    justifyContent: "flex-end",
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F3F4F6",
  },
  wordDisplay: {
    alignItems: "center",
    paddingVertical: spacing.xl,
  },
  wordIconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
  },
  wordText: {
    fontSize: 48,
    fontWeight: typography.weights.bold,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  wordPhonetic: {
    fontSize: typography.sizes.lg,
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  wordCategory: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  tipsCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "#EFF6FF",
    borderRadius: 12,
    padding: spacing.md,
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  tipsText: {
    flex: 1,
    fontSize: typography.sizes.sm,
    color: colors.text,
    lineHeight: 20,
  },
  ttsButton: {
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
