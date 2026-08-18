import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { ScoreResult, getAccuracyScore } from "../../services/scoring.service";
import { cleanTranscription } from "../../utils/text-cleanup";
import { CueLevel } from "./CueHierarchyHeader";

interface ClinicalScorePanelProps {
  score: ScoreResult;
  cueLevel?: CueLevel;
  targetText?: string;
  type?: "sounds" | "words" | "sentences";
}

const CUE_LEVEL_LABELS: Record<CueLevel, string> = {
  1: "L1: Full Support",
  2: "L2: Partial Cue",
  3: "L3: Visual Only",
  4: "L4: Independent Recall",
};

export const ClinicalScorePanel: React.FC<ClinicalScorePanelProps> = ({
  score,
  cueLevel,
  targetText,
  type = "words",
}) => {
  const accuracy = getAccuracyScore(score);
  const pron = Math.round(Number(score.pronunciation ?? 0));
  const fluency = Math.round(Number(score.fluency ?? 0));
  const weakSounds = score.weak_sounds ?? [];
  const detected = cleanTranscription(score.transcription || "");

  const isHigh = accuracy >= 75;
  const isMed = accuracy >= 50 && accuracy < 75;

  const badgeBg = isHigh ? "#ECFDF5" : isMed ? "#FEF3C7" : "#FEF2F2";
  const badgeColor = isHigh ? "#059669" : isMed ? "#D97706" : "#DC2626";

  return (
    <View style={styles.card}>
      {/* Header with Title & Overall Accuracy Badge */}
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <MaterialCommunityIcons name="clipboard-text-outline" size={20} color="#00A8E8" />
          <Text style={styles.title}>AI Clinical Speech Analysis</Text>
        </View>

        <View style={[styles.badge, { backgroundColor: badgeBg }]}>
          <Text style={[styles.badgeText, { color: badgeColor }]}>
            {accuracy}% Accuracy
          </Text>
        </View>
      </View>

      {/* Detected Speech Row */}
      {detected ? (
        <View style={styles.detectedRow}>
          <Text style={styles.detectedLabel}>
            {type === "sounds" ? "Detected Sound:" : type === "sentences" ? "Detected Sentence:" : "Detected Word:"}
          </Text>
          <Text style={styles.detectedVal}>"{detected}"</Text>
        </View>
      ) : null}

      {/* Clinical Metrics Breakdown */}
      <View style={styles.metricsContainer}>
        <Text style={styles.sectionLabel}>CLINICAL METRICS BREAKDOWN</Text>

        <View style={styles.metricsGrid}>
          {/* Pronunciation Metric */}
          <View style={styles.metricCard}>
            <View style={styles.metricIconWrap}>
              <Ionicons name="mic-outline" size={16} color="#00A8E8" />
            </View>
            <View>
              <Text style={styles.metricVal}>{pron}%</Text>
              <Text style={styles.metricLab}>Pronunciation</Text>
            </View>
          </View>

          {/* Fluency Metric */}
          <View style={styles.metricCard}>
            <View style={[styles.metricIconWrap, { backgroundColor: "#F3E8FF" }]}>
              <MaterialCommunityIcons name="speedometer" size={16} color="#7C3AED" />
            </View>
            <View>
              <Text style={styles.metricVal}>{fluency}%</Text>
              <Text style={styles.metricLab}>Vocal Flow</Text>
            </View>
          </View>

          {/* Cue Support Independence */}
          {cueLevel ? (
            <View style={styles.metricCard}>
              <View style={[styles.metricIconWrap, { backgroundColor: "#FEF3C7" }]}>
                <Ionicons name="stats-chart" size={16} color="#D97706" />
              </View>
              <View>
                <Text style={styles.metricVal}>{CUE_LEVEL_LABELS[cueLevel] || `L${cueLevel}`}</Text>
                <Text style={styles.metricLab}>Assistance Level</Text>
              </View>
            </View>
          ) : null}
        </View>
      </View>

      {/* Phoneme Weakness & Error Analysis */}
      <View style={styles.phonemeSection}>
        <Text style={styles.sectionLabel}>TARGETED PHONEME ANALYSIS</Text>

        {weakSounds.length > 0 ? (
          <View style={styles.weakPill}>
            <Ionicons name="warning-outline" size={16} color="#D97706" />
            <Text style={styles.weakPillText}>
              Focus Phonemes: {weakSounds.map((s) => `/${s}/`).join(", ")}
            </Text>
          </View>
        ) : (
          <View style={styles.clearPill}>
            <Ionicons name="checkmark-circle" size={16} color="#059669" />
            <Text style={styles.clearPillText}>
              ✓ Clear Articulation (No distortion detected)
            </Text>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 18,
    gap: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flex: 1,
    flexShrink: 1,
  },
  title: {
    fontSize: 13.5,
    fontWeight: "800",
    color: "#0F172A",
    flexShrink: 1,
  },
  badge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
    alignSelf: "center",
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "800",
  },
  detectedRow: {
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  detectedLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#64748B",
  },
  detectedVal: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F172A",
  },
  sectionLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: "#94A3B8",
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  metricsContainer: {
    gap: 4,
  },
  metricsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  metricCard: {
    flex: 1,
    minWidth: 100,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#F8FAFC",
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  metricIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: "#E0F2FE",
    alignItems: "center",
    justifyContent: "center",
  },
  metricVal: {
    fontSize: 13,
    fontWeight: "800",
    color: "#0F172A",
  },
  metricLab: {
    fontSize: 10,
    fontWeight: "600",
    color: "#64748B",
  },
  phonemeSection: {
    gap: 4,
  },
  weakPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#FEF3C7",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  weakPillText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#D97706",
  },
  clearPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#ECFDF5",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  clearPillText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#059669",
  },
});
