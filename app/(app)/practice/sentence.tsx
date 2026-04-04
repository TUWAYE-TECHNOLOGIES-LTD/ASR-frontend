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
import Button from "../../../components/ui/Button";
import { colors } from "../../../constants/colors";
import { spacing } from "../../../constants/spacing";
import { typography } from "../../../constants/typography";
import { useAudioRecorder } from "../../../hooks/useAudioRecorder";
import { useASR } from "../../../hooks/useASR";
import { saveSession } from "../../../utils/therapy-sessions";
import { useLang } from "../../../contexts/LanguageContext";

type PracticeMode = "list" | "individual" | "guided";
type SentenceDifficulty = "easy" | "medium" | "hard";

interface Sentence {
  id: number;
  text: string;
  difficulty: SentenceDifficulty;
  category: string;
  wordCount: number;
  targetPatterns: string[];
  tips: string;
}

// Sentence library with progression from easy to hard
const SENTENCE_LIBRARY: Sentence[] = [
  // EASY - Simple, 3-5 words
  {
    id: 1,
    text: "Hello, how are you?",
    difficulty: "easy",
    category: "Greetings",
    wordCount: 4,
    targetPatterns: ["hello how are you", "hello how are you", "how are you"],
    tips: "Start with Hello, then pause slightly before asking the question",
  },
  {
    id: 2,
    text: "My name is Robert.",
    difficulty: "easy",
    category: "Introduction",
    wordCount: 4,
    targetPatterns: ["my name is robert", "name is robert", "robert"],
    tips: "Speak clearly, stress your name at the end",
  },
  {
    id: 3,
    text: "I would like water.",
    difficulty: "easy",
    category: "Requests",
    wordCount: 4,
    targetPatterns: ["i would like water", "like water", "water"],
    tips: "Clear pronunciation of each word",
  },
  {
    id: 4,
    text: "What time is it?",
    difficulty: "easy",
    category: "Questions",
    wordCount: 4,
    targetPatterns: ["what time is it", "time is it", "what time"],
    tips: "Use rising intonation at the end for a question",
  },

  // MEDIUM - Longer, 5-8 words
  {
    id: 5,
    text: "Can you help me please?",
    difficulty: "medium",
    category: "Requests",
    wordCount: 5,
    targetPatterns: [
      "can you help me please",
      "help me please",
      "can you help",
    ],
    tips: "Polite tone, emphasize please at the end",
  },
  {
    id: 6,
    text: "I am very happy today.",
    difficulty: "medium",
    category: "Emotions",
    wordCount: 5,
    targetPatterns: ["i am very happy today", "very happy", "happy today"],
    tips: "Express emotion through your voice, not just words",
  },
  {
    id: 7,
    text: "The weather is beautiful this morning.",
    difficulty: "medium",
    category: "Observations",
    wordCount: 6,
    targetPatterns: [
      "weather is beautiful this morning",
      "beautiful morning",
      "weather",
    ],
    tips: "Use natural pacing, don't rush through adjectives",
  },
  {
    id: 8,
    text: "I enjoy reading books in the evening.",
    difficulty: "medium",
    category: "Hobbies",
    wordCount: 7,
    targetPatterns: [
      "enjoy reading books evening",
      "reading books",
      "enjoy reading",
    ],
    tips: "Maintain steady rhythm throughout the sentence",
  },

  // HARD - Complex, 8+ words
  {
    id: 9,
    text: "I appreciate your help with this important project.",
    difficulty: "hard",
    category: "Professional",
    wordCount: 8,
    targetPatterns: [
      "appreciate your help important project",
      "important project",
      "appreciate",
    ],
    tips: "Stress key words: appreciate, important, project",
  },
  {
    id: 10,
    text: "Would you like to join us for dinner this evening?",
    difficulty: "hard",
    category: "Social",
    wordCount: 10,
    targetPatterns: [
      "would you like join us dinner evening",
      "join us dinner",
      "this evening",
    ],
    tips: "Natural conversational pace, emphasize the invitation",
  },
];

export default function SentencePracticeScreen() {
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
  const [activeSentenceIndex, setActiveSentenceIndex] = useState<number | null>(
    null,
  );
  const [completedSentences, setCompletedSentences] = useState<number[]>([]);
  const [sentenceScores, setSentenceScores] = useState<Map<number, number>>(
    new Map(),
  );
  const [sessionStartTime, setSessionStartTime] = useState(Date.now());

  // Modal states
  const [showRestPeriod, setShowRestPeriod] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [guidedSessionActive, setGuidedSessionActive] = useState(false);

  // Current sentence being practiced
  const [currentRecordingForSentence, setCurrentRecordingForSentence] =
    useState<number | null>(null);

  // Audio playback states
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [playbackSound, setPlaybackSound] = useState<Audio.Sound | null>(null);
  const [isPlayingRecording, setIsPlayingRecording] = useState(false);

  const activeSentence =
    activeSentenceIndex !== null ? SENTENCE_LIBRARY[activeSentenceIndex] : null;
  const nextSentence =
    activeSentenceIndex !== null &&
    activeSentenceIndex < SENTENCE_LIBRARY.length - 1
      ? SENTENCE_LIBRARY[activeSentenceIndex + 1]
      : null;

  // Calculate score based on transcription match
  const calculateScore = useCallback(
    (sentenceId: number, transcription: string): number => {
      const sentence = SENTENCE_LIBRARY.find((s) => s.id === sentenceId);
      if (!sentence || !transcription) return 0;

      const normalizedTranscription = transcription.toLowerCase().trim();
      const sentenceLower = sentence.text.toLowerCase();

      // Exact match
      if (normalizedTranscription === sentenceLower) {
        return 100;
      }

      // Match with target patterns
      for (const pattern of sentence.targetPatterns) {
        if (normalizedTranscription === pattern.toLowerCase()) {
          return 95;
        }
      }

      // Contains the sentence
      if (normalizedTranscription.includes(sentenceLower)) {
        return 85;
      }

      // Contains key words from sentence
      const words = sentenceLower.split(/\s+/);
      const matchedWords = words.filter((word) =>
        normalizedTranscription.includes(word),
      );
      const matchPercentage = (matchedWords.length / words.length) * 100;

      if (matchPercentage >= 70) return 75;
      if (matchPercentage >= 50) return 60;
      if (matchPercentage >= 25) return 40;

      return 20;
    },
    [],
  );

  // Handle ASR result
  useEffect(() => {
    if (transcription && currentRecordingForSentence !== null) {
      const score = calculateScore(currentRecordingForSentence, transcription);
      setSentenceScores((prev) =>
        new Map(prev).set(currentRecordingForSentence, score),
      );

      // Mark as completed
      if (!completedSentences.includes(currentRecordingForSentence)) {
        setCompletedSentences((prev) => [...prev, currentRecordingForSentence]);
      }

      setCurrentRecordingForSentence(null);
    }
  }, [
    transcription,
    currentRecordingForSentence,
    calculateScore,
    completedSentences,
  ]);

  // Cleanup playback sound on unmount
  useEffect(() => {
    return () => {
      if (playbackSound) {
        playbackSound.unloadAsync();
      }
    };
  }, [playbackSound]);

  // Play TTS pronunciation of the sentence
  const playPronunciation = useCallback(async () => {
    if (!activeSentence || isSpeaking) return;

    setIsSpeaking(true);
    try {
      await Speech.speak(activeSentence.text, {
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
  }, [activeSentence, isSpeaking]);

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
    (sentenceId: number) => {
      const index = SENTENCE_LIBRARY.findIndex((s) => s.id === sentenceId);
      setActiveSentenceIndex(index);
      setPracticeMode("individual");
      resetASR();
    },
    [resetASR],
  );

  // Guided session mode
  const startGuidedSession = useCallback(() => {
    setSessionStartTime(Date.now());
    setCompletedSentences([]);
    setSentenceScores(new Map());
    setActiveSentenceIndex(0);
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
    if (audioUri && activeSentenceIndex !== null && !isRecording) {
      const sentenceId = SENTENCE_LIBRARY[activeSentenceIndex].id;
      setCurrentRecordingForSentence(sentenceId);
      processAudio(audioUri);
    }
  }, [audioUri, activeSentenceIndex, isRecording, processAudio]);

  const handleExerciseComplete = useCallback(() => {
    if (activeSentenceIndex === null) return;

    if (practiceMode === "individual") {
      setActiveSentenceIndex(null);
      setPracticeMode("list");
    } else if (practiceMode === "guided") {
      if (activeSentenceIndex < SENTENCE_LIBRARY.length - 1) {
        setActiveSentenceIndex(null);
        setShowRestPeriod(true);
      } else {
        finishGuidedSession();
      }
    }
  }, [activeSentenceIndex, practiceMode]);

  const handleExerciseSkip = useCallback(() => {
    if (practiceMode === "individual") {
      setActiveSentenceIndex(null);
      setPracticeMode("list");
    } else if (practiceMode === "guided") {
      if (
        activeSentenceIndex !== null &&
        activeSentenceIndex < SENTENCE_LIBRARY.length - 1
      ) {
        setActiveSentenceIndex(null);
        setShowRestPeriod(true);
      } else {
        finishGuidedSession();
      }
    }
  }, [practiceMode, activeSentenceIndex]);

  const handleRestComplete = useCallback(() => {
    setShowRestPeriod(false);
    if (activeSentenceIndex !== null) {
      setActiveSentenceIndex(activeSentenceIndex + 1);
    }
  }, [activeSentenceIndex]);

  const finishGuidedSession = useCallback(() => {
    setGuidedSessionActive(false);
    setActiveSentenceIndex(null);
    setPracticeMode("list");
    setShowSummary(true);
  }, []);

  const handleSummaryClose = useCallback(async () => {
    setShowSummary(false);
    await handleSaveSession();
  }, []);

  const handleSaveSession = useCallback(async () => {
    if (completedSentences.length === 0) return;

    const duration = Math.floor((Date.now() - sessionStartTime) / 1000);
    const avgScore =
      Array.from(sentenceScores.values()).reduce((a, b) => a + b, 0) /
        sentenceScores.size || 0;

    await saveSession({
      exerciseType: "sentence",
      exerciseName: `Sentence Practice (${completedSentences.length} sentences)`,
      date: new Date().toISOString(),
      duration,
      score: Math.round(avgScore),
      transcription: completedSentences
        .map((id) => SENTENCE_LIBRARY.find((s) => s.id === id)?.text)
        .join(". "),
      completed: true,
    });
  }, [completedSentences, sessionStartTime, sentenceScores]);

  const completedSentenceObjects = useMemo(() => {
    return completedSentences
      .map((id) => {
        const sentence = SENTENCE_LIBRARY.find((s) => s.id === id);
        if (!sentence) return null;
        return {
          id: sentence.id.toString(),
          title: sentence.text,
          description: `${sentence.category} • ${sentence.wordCount} words`,
          duration: 0,
          icon: "chatbox" as any,
          score: sentenceScores.get(sentence.id),
        };
      })
      .filter(Boolean) as any[];
  }, [completedSentences, sentenceScores]);

  const getDifficultyColor = (difficulty: SentenceDifficulty): string => {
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
      {practiceMode !== "list" && activeSentence && (
        <View style={styles.practiceOverlay}>
          <View style={styles.practiceContainer}>
            {/* Header */}
            <View style={styles.practiceHeader}>
              <TouchableOpacity
                onPress={() => {
                  setActiveSentenceIndex(null);
                  setPracticeMode("list");
                  setGuidedSessionActive(false);
                }}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={28} color={colors.text} />
              </TouchableOpacity>
            </View>

            {/* Sentence Display */}
            <View style={styles.sentenceDisplay}>
              <View style={styles.sentenceIconContainer}>
                <Ionicons name="chatbox" size={36} color={colors.primary} />
              </View>
              <Text style={styles.sentenceText}>{activeSentence.text}</Text>
              <Text style={styles.sentenceCategory}>
                {activeSentence.category} • {activeSentence.wordCount} words
              </Text>
              <View style={styles.tipsCard}>
                <Ionicons
                  name="information-circle"
                  size={20}
                  color={colors.primary}
                />
                <Text style={styles.tipsText}>{activeSentence.tips}</Text>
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
              currentRecordingForSentence === null && (
                <View style={styles.resultCard}>
                  <Text style={styles.resultLabel}>You said:</Text>
                  <Text style={styles.resultTranscription}>
                    "{transcription}"
                  </Text>
                  {activeSentence && (
                    <View style={styles.scoreDisplay}>
                      <Text style={styles.scoreLabel}>Accuracy:</Text>
                      <Text
                        style={[
                          styles.scoreValue,
                          {
                            color:
                              (sentenceScores.get(activeSentence.id) || 0) >= 70
                                ? "#10B981"
                                : "#F59E0B",
                          },
                        ]}
                      >
                        {sentenceScores.get(activeSentence.id) || 0}%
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
                <Text style={styles.skipText}>Skip Sentence</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      <RestPeriod
        visible={showRestPeriod}
        nextExerciseTitle={nextSentence ? `Sentence: ${nextSentence.text}` : ""}
        exerciseNumber={(activeSentenceIndex || 0) + 2}
        totalExercises={SENTENCE_LIBRARY.length}
        onComplete={handleRestComplete}
        onSkip={handleRestComplete}
      />

      <SessionSummary
        visible={showSummary}
        completedExercises={completedSentenceObjects}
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
            <Text style={styles.headerTitle}>{t("sentence_header")}</Text>
            <View style={styles.headerRightSpacer} />
          </View>

          <ScrollView
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            {/* Instruction Card */}
            <View style={styles.instructionCard}>
              <Text style={styles.instructionTitle}>
                💬 Sentence Pronunciation Practice
              </Text>
              <Text style={styles.instructionText}>
                Practice pronouncing sentences clearly. Listen to the example,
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
                      Practice all {SENTENCE_LIBRARY.length} sentences with
                      progress tracking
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
            {completedSentences.length > 0 && (
              <View style={styles.progressCard}>
                <Text style={styles.progressTitle}>Your Progress</Text>
                <View style={styles.progressBarContainer}>
                  <View
                    style={[
                      styles.progressBar,
                      {
                        width: `${(completedSentences.length / SENTENCE_LIBRARY.length) * 100}%`,
                      },
                    ]}
                  />
                </View>
                <Text style={styles.progressText}>
                  {completedSentences.length} of {SENTENCE_LIBRARY.length}{" "}
                  sentences completed
                </Text>
              </View>
            )}

            {/* Sentence List */}
            <Text style={styles.sectionTitle}>Select a Sentence</Text>
            <View style={styles.sentencesList}>
              {SENTENCE_LIBRARY.map((sentence) => {
                const isCompleted = completedSentences.includes(sentence.id);
                const score = sentenceScores.get(sentence.id);

                return (
                  <TouchableOpacity
                    key={sentence.id}
                    style={[
                      styles.sentenceCard,
                      isCompleted && styles.sentenceCardCompleted,
                    ]}
                    onPress={() => startIndividualPractice(sentence.id)}
                  >
                    <View style={styles.sentenceCardLeft}>
                      <View style={styles.sentenceCardIconBox}>
                        <Ionicons
                          name="chatbox"
                          size={24}
                          color={colors.primary}
                        />
                      </View>
                      <View style={styles.sentenceCardContent}>
                        <View style={styles.sentenceCardTitleRow}>
                          <Text
                            style={styles.sentenceCardText}
                            numberOfLines={1}
                          >
                            {sentence.text}
                          </Text>
                          <View
                            style={[
                              styles.difficultyBadge,
                              {
                                backgroundColor:
                                  getDifficultyColor(sentence.difficulty) +
                                  "20",
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.difficultyText,
                                {
                                  color: getDifficultyColor(
                                    sentence.difficulty,
                                  ),
                                },
                              ]}
                            >
                              {sentence.difficulty}
                            </Text>
                          </View>
                        </View>
                        <Text style={styles.sentenceCardCategory}>
                          {sentence.category} • {sentence.wordCount} words
                        </Text>
                        {isCompleted && score !== undefined && (
                          <Text style={styles.sentenceCardScore}>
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
  sentencesList: {
    gap: spacing.md,
  },
  sentenceCard: {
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
  sentenceCardCompleted: {
    backgroundColor: "#F0FDF4",
    borderWidth: 1,
    borderColor: "#10B981",
  },
  sentenceCardLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  sentenceCardIconBox: {
    width: 50,
    height: 50,
    borderRadius: 12,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing.md,
  },
  sentenceCardContent: {
    flex: 1,
  },
  sentenceCardTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    marginBottom: 4,
  },
  sentenceCardText: {
    flex: 1,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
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
  sentenceCardCategory: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
  },
  sentenceCardScore: {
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
  sentenceDisplay: {
    alignItems: "center",
    paddingVertical: spacing.xl,
  },
  sentenceIconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
  },
  sentenceText: {
    fontSize: 36,
    fontWeight: typography.weights.bold,
    color: colors.text,
    marginBottom: spacing.sm,
    textAlign: "center",
    lineHeight: 44,
  },
  sentenceCategory: {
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
