import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import * as Speech from "expo-speech";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import RecordButton from "../../../components/audio/RecordButton";
import { LanguageDropdownModal } from "../../../components/LanguageDropdownModal";
import { CueHierarchyHeader, CueLevel } from "../../../components/practice/CueHierarchyHeader";
import { colors } from "../../../constants/colors";
import { useLang } from "../../../contexts/LanguageContext";
import { usePractice } from "../../../hooks/usePractice";
import { cleanTranscription } from "../../../utils/text-cleanup";

export default function SentencePracticeScreen() {
  const router = useRouter();
  const { t, lang } = useLang();
  const {
    current,
    currentIndex,
    items,
    isLoadingContent,
    isRecording,
    isScoring,
    score,
    scoreError,
    toggleRecording,
    next,
    prev,
  } = usePractice("sentences");

  // Cue Hierarchy State (Level 1: Full Support -> Level 4: Independent Memory Recall)
  const [cueLevel, setCueLevel] = useState<CueLevel>(1);
  const [consecutiveSuccessCount, setConsecutiveSuccessCount] = useState(0);
  const [isPlayingExample, setIsPlayingExample] = useState(false);
  const [revealedMemory, setRevealedMemory] = useState(false);

  // Reset memory reveal on sentence change
  useEffect(() => {
    setRevealedMemory(false);
  }, [currentIndex, cueLevel]);

  // Update cue level dynamically based on AI scoring feedback
  useEffect(() => {
    if (score) {
      const overallScore = Number(score.overall || 0);
      if (overallScore >= 75) {
        const nextCount = consecutiveSuccessCount + 1;
        if (nextCount >= 3) {
          setConsecutiveSuccessCount(0);
          if (cueLevel < 4) setCueLevel((cueLevel + 1) as CueLevel);
        } else {
          setConsecutiveSuccessCount(nextCount);
        }
      } else if (overallScore < 50) {
        setConsecutiveSuccessCount(0);
      }
    }
  }, [score]);

  const playAudio = (text: string) => {
    if (isPlayingExample) {
      Speech.stop();
      setIsPlayingExample(false);
      return;
    }
    setIsPlayingExample(true);
    Speech.speak(text, {
      language: lang === ("sw" as any) ? "sw-KE" : "en-US",
      onDone: () => setIsPlayingExample(false),
      onStopped: () => setIsPlayingExample(false),
      onError: () => setIsPlayingExample(false),
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header aligned on single line */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          hitSlop={10}
        >
          <Ionicons name="chevron-back" size={24} color="#64748B" />
        </TouchableOpacity>

        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle}>Sentence Fluency</Text>
          <Text style={styles.headerSub}>Phrasing & Conversational Rhythm</Text>
        </View>

        <LanguageDropdownModal />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Cue Hierarchy Guidance Bar */}
        <CueHierarchyHeader
          cueLevel={cueLevel}
          consecutiveSuccessCount={consecutiveSuccessCount}
          onSelectLevel={setCueLevel}
        />

        {/* Clinical Guidance Hero Card */}
        <View style={styles.heroCard}>
          <View style={styles.heroBadge}>
            <MaterialCommunityIcons name="chat-processing-outline" size={16} color="#00A8E8" />
            <Text style={styles.heroBadgeText}>CONVERSATIONAL PHRASING DRILLS</Text>
          </View>
          <Text style={styles.heroTitle}>Continuous Speech & Pacing</Text>
          <Text style={styles.heroDesc}>
            Practice connected sentences using diaphragmatic breath support to prevent speech blocks and improve voice naturalness.
          </Text>
        </View>

        {isLoadingContent ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator color="#00A8E8" size="large" />
          </View>
        ) : current ? (
          <>
            {/* Sentence Prompt Card */}
            <View style={styles.promptCard}>
              <View style={styles.levelBadgeRow}>
                <View
                  style={[
                    styles.levelPillBadge,
                    cueLevel === 1 && { backgroundColor: "#ECFDF5" },
                    cueLevel === 2 && { backgroundColor: "#F0F9FF" },
                    cueLevel === 3 && { backgroundColor: "#FEF3C7" },
                    cueLevel === 4 && { backgroundColor: "#F3E8FF" },
                  ]}
                >
                  <Text
                    style={[
                      styles.levelPillText,
                      cueLevel === 1 && { color: "#059669" },
                      cueLevel === 2 && { color: "#00A8E8" },
                      cueLevel === 3 && { color: "#D97706" },
                      cueLevel === 4 && { color: "#7C3AED" },
                    ]}
                  >
                    {cueLevel === 1 && "LEVEL 1: FULL SUPPORT"}
                    {cueLevel === 2 && "LEVEL 2: FIRST WORD HINT"}
                    {cueLevel === 3 && "LEVEL 3: MINIMAL SUPPORT (NO AUDIO)"}
                    {cueLevel === 4 && "LEVEL 4: INDEPENDENT SENTENCE RECALL"}
                  </Text>
                </View>
              </View>

              {/* Sentence Display Text */}
              <Text style={styles.promptText}>
                {cueLevel === 1 && (current?.text || current?.display)}
                {cueLevel === 2 && (((current?.text || current?.display || "").split(" ")[0]) || "") + " ..."}
                {cueLevel === 3 && (current?.text || current?.display)}
                {cueLevel === 4 &&
                  (revealedMemory
                    ? current?.text || current?.display
                    : "[ Speak Full Sentence From Memory ]")}
              </Text>

              {current.translation && (
                <Text style={styles.translationText}>Translation: "{current.translation}"</Text>
              )}

              {/* Level 4 Memory Peek Option */}
              {cueLevel === 4 && (
                <TouchableOpacity
                  style={styles.revealBtn}
                  onPress={() => setRevealedMemory((prev) => !prev)}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name={revealedMemory ? "eye-off-outline" : "eye-outline"}
                    size={16}
                    color="#7C3AED"
                  />
                  <Text style={styles.revealBtnText}>
                    {revealedMemory ? "Hide Sentence" : "Peek Target Sentence"}
                  </Text>
                </TouchableOpacity>
              )}

              {/* Audio Playback Model (Available on Level 1 & Level 2) */}
              {cueLevel <= 2 && (
                <TouchableOpacity
                  onPress={() => playAudio(current?.display ?? current?.text)}
                  style={styles.audioBtn}
                  disabled={isPlayingExample}
                  activeOpacity={0.8}
                >
                  {isPlayingExample ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <>
                      <Ionicons name="volume-high" size={18} color="#FFFFFF" />
                      <Text style={styles.audioBtnText}>Hear Sentence Flow</Text>
                    </>
                  )}
                </TouchableOpacity>
              )}
            </View>

            {/* Navigation Bar */}
            <View style={styles.navRow}>
              <TouchableOpacity onPress={prev} style={styles.navBtn} activeOpacity={0.8}>
                <Ionicons name="chevron-back" size={20} color="#00A8E8" />
                <Text style={styles.navBtnText}>Prev</Text>
              </TouchableOpacity>
              <Text style={styles.navLabel}>
                Sentence {currentIndex + 1} of {items.length}
              </Text>
              <TouchableOpacity onPress={next} style={styles.navBtn} activeOpacity={0.8}>
                <Text style={styles.navBtnText}>Next</Text>
                <Ionicons name="chevron-forward" size={20} color="#00A8E8" />
              </TouchableOpacity>
            </View>

            {/* Microphone & Recording Section */}
            <View style={styles.micSection}>
              <RecordButton
                isRecording={isRecording}
                onPress={toggleRecording}
              />
              <Text style={styles.recordHint}>
                {isRecording
                  ? "Listening... Speak the sentence clearly"
                  : isScoring
                  ? "Analyzing sentence fluency & pronunciation..."
                  : "Tap microphone to record sentence"}
              </Text>
            </View>

            {/* AI Score Feedback */}
            {scoreError && (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={20} color="#EF4444" />
                <Text style={styles.errorText}>{scoreError}</Text>
              </View>
            )}

            {score && !isScoring && (
              <View style={styles.scoreCard}>
                <View style={styles.scoreHeader}>
                  <Text style={styles.scoreTitle}>AI Speech Evaluation</Text>
                  <View
                    style={[
                      styles.scoreBadge,
                      {
                        backgroundColor:
                          Number(score.overall || 0) >= 75
                            ? "#ECFDF5"
                            : Number(score.overall || 0) >= 50
                            ? "#FEF3C7"
                            : "#FEF2F2",
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.scoreBadgeText,
                        {
                          color:
                            Number(score.overall || 0) >= 75
                              ? "#059669"
                              : Number(score.overall || 0) >= 50
                              ? "#D97706"
                              : "#DC2626",
                        },
                      ]}
                    >
                      {Number(score.overall || 0)}% Accuracy
                    </Text>
                  </View>
                </View>

                {score.transcription && (
                  <View style={styles.transcriptionRow}>
                    <Text style={styles.transcriptionLabel}>Detected Sentence:</Text>
                    <Text style={styles.transcriptionVal}>
                      "{cleanTranscription(score.transcription)}"
                    </Text>
                  </View>
                )}
              </View>
            )}
          </>
        ) : (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyText}>No sentences available.</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  loadingContainer: { paddingVertical: 40, alignItems: "center" },

  /* Header */
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  backBtn: { padding: 4 },
  headerTitleWrap: { alignItems: "center" },
  headerTitle: { fontSize: 18, fontWeight: "800", color: "#0F172A" },
  headerSub: { fontSize: 11, fontWeight: "600", color: "#64748B" },

  content: { padding: 20, paddingBottom: 40, gap: 16 },

  /* Hero Banner */
  heroCard: {
    backgroundColor: "#0F172A",
    borderRadius: 20,
    padding: 20,
    gap: 8,
  },
  heroBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(0, 168, 232, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    alignSelf: "flex-start",
  },
  heroBadgeText: { color: "#00A8E8", fontSize: 10, fontWeight: "800", letterSpacing: 0.5 },
  heroTitle: { color: "#FFFFFF", fontSize: 19, fontWeight: "800" },
  heroDesc: { color: "#94A3B8", fontSize: 13, lineHeight: 19 },

  /* Prompt Card */
  promptCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  levelBadgeRow: { marginBottom: 2 },
  levelPillBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  levelPillText: { fontSize: 10, fontWeight: "800", letterSpacing: 0.5 },

  promptText: { fontSize: 24, fontWeight: "800", color: "#0F172A", lineHeight: 34, textAlign: "center" },
  translationText: { fontSize: 13, color: "#64748B", fontWeight: "600", textAlign: "center" },

  revealBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#F3E8FF",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  revealBtnText: { fontSize: 12, fontWeight: "700", color: "#7C3AED" },

  audioBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#00A8E8",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
    marginTop: 4,
  },
  audioBtnText: { color: "#FFFFFF", fontWeight: "800", fontSize: 13 },

  /* Navigation Bar */
  navRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  navBtn: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8 },
  navBtnText: { fontSize: 13, fontWeight: "700", color: "#00A8E8" },
  navLabel: { fontSize: 13, fontWeight: "700", color: "#64748B" },

  /* Microphone & Recording */
  micSection: { alignItems: "center", gap: 12, paddingVertical: 10 },
  recordHint: { fontSize: 13, fontWeight: "700", color: "#64748B" },

  /* Score Feedback */
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FEF2F2",
    padding: 14,
    borderRadius: 14,
  },
  errorText: { color: "#DC2626", fontSize: 13, fontWeight: "600" },

  scoreCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 18,
    gap: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  scoreHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  scoreTitle: { fontSize: 15, fontWeight: "800", color: "#0F172A" },
  scoreBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  scoreBadgeText: { fontSize: 12, fontWeight: "800" },
  transcriptionRow: { flexDirection: "row", gap: 6, alignItems: "center" },
  transcriptionLabel: { fontSize: 13, color: "#64748B" },
  transcriptionVal: { fontSize: 14, fontWeight: "700", color: "#0F172A", flex: 1 },

  emptyWrap: { padding: 40, alignItems: "center" },
  emptyText: { color: "#64748B", fontSize: 14 },
});
