import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Circle, Svg } from "react-native-svg";
import { SubscriptionGuard } from "../../../components/payment/SubscriptionGuard";
import { sessionsRepository } from "../../../services/sessions.repository";
import type { PracticeSession } from "../../../utils/sessions";
import { cleanTranscription } from "../../../utils/text-cleanup";

function feedbackMessage(overall: string, pronunciation: number): string {
  if (pronunciation >= 80) return "Excellent! Keep up the great work.";
  if (pronunciation >= 70) return "Good progress — a little more practice will help.";
  if (pronunciation >= 50) return "Keep practicing — you're getting closer.";
  return overall || "Try again when you're ready.";
}

export default function FeedbackScreen() {
  const router = useRouter();
  const [session, setSession] = useState<PracticeSession | null>(null);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoading(true);
      sessionsRepository
        .getLatest()
        .then((latest) => {
          if (active) setSession(latest);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }, []),
  );

  const score = session?.pronunciation ?? 0;
  const fluency = session?.fluency ?? 0;
  const fluencyProgress = fluency / 100;
  const weakSounds = session?.weak_sounds ?? [];

  const radius = 70;
  const strokeWidth = 12;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#00A8E8" />
      </View>
    );
  }

  return (
    <SubscriptionGuard featureName="Detailed Feedback">
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.push("/(app)/practice" as any)}
            style={styles.backButton}
          >
            <Ionicons name="chevron-back" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Feedback</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {!session ? (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>No practice session yet</Text>
              <Text style={styles.feedbackText}>
                Complete a sound, word, or sentence exercise to see your scores here.
              </Text>
              <TouchableOpacity
                style={styles.linkBtn}
                onPress={() => router.push("/(app)/exercise" as any)}
              >
                <Text style={styles.linkBtnText}>Go to exercises</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Pronunciation Score</Text>
                <View style={styles.circleContainer}>
                  <Svg width={160} height={160}>
                    <Circle
                      cx={80}
                      cy={80}
                      r={radius}
                      stroke="#E0E0E0"
                      strokeWidth={strokeWidth}
                      fill="none"
                    />
                    <Circle
                      cx={80}
                      cy={80}
                      r={radius}
                      stroke="#00A8E8"
                      strokeWidth={strokeWidth}
                      fill="none"
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                      rotation="-90"
                      origin="80, 80"
                    />
                  </Svg>
                  <View style={styles.scoreTextContainer}>
                    <Text style={styles.scoreText}>{score}%</Text>
                  </View>
                </View>
                <Text style={styles.feedbackText}>
                  {feedbackMessage(session.overall, score)}
                </Text>
                <Text style={styles.referenceText}>
                  Target: "{session.reference}"
                </Text>
                <Text style={styles.referenceText}>
                  You said: "{cleanTranscription(session.transcription)}"
                </Text>
              </View>

              <View style={styles.card}>
                <Text style={styles.cardTitle}>Fluency</Text>
                <View style={styles.progressBarContainer}>
                  <View
                    style={[
                      styles.progressBarFill,
                      { width: `${fluencyProgress * 100}%` },
                    ]}
                  />
                </View>
                <Text style={styles.fluencyText}>{fluency}% — {session.overall}</Text>
              </View>

              <View style={styles.card}>
                <Text style={styles.cardTitle}>Weak Sounds Detected</Text>
                {weakSounds.length === 0 ? (
                  <Text style={styles.feedbackText}>
                    No weak sounds flagged — nice work!
                  </Text>
                ) : (
                  <View style={styles.soundsContainer}>
                    <View style={styles.soundRow}>
                      {weakSounds.map((sound) => (
                        <View key={sound} style={styles.soundBadge}>
                          <Ionicons name="volume-medium-outline" size={16} color="#666" />
                          <Text style={styles.soundText}>{sound}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}
              </View>
            </>
          )}

          <View style={{ height: 120 }} />
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.finishButton}
            onPress={() => router.push("/(app)/home" as any)}
            activeOpacity={0.9}
          >
            <Ionicons name="trophy" size={24} color="#fff" />
            <Text style={styles.finishButtonText}>FINISH</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.floatingButton}
          onPress={() => router.push("/(app)/therapy/guardian" as any)}
          activeOpacity={0.8}
        >
          <Ionicons name="call" size={26} color="#fff" />
        </TouchableOpacity>
      </View>
    </SubscriptionGuard>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F9FC" },
  centered: { justifyContent: "center", alignItems: "center" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 16,
    backgroundColor: "#fff",
  },
  backButton: { width: 40, height: 40, justifyContent: "center", alignItems: "center" },
  headerTitle: { fontSize: 18, fontWeight: "600", color: "#1A1A1A" },
  content: { flex: 1, paddingHorizontal: 20, paddingTop: 20 },
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 24,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  cardTitle: { fontSize: 18, fontWeight: "600", color: "#1A1A1A", marginBottom: 20 },
  circleContainer: {
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 20,
    position: "relative",
  },
  scoreTextContainer: {
    position: "absolute",
    top: 0, left: 0, right: 0, bottom: 0,
    justifyContent: "center",
    alignItems: "center",
  },
  scoreText: { fontSize: 48, fontWeight: "700", color: "#00A8E8" },
  feedbackText: { fontSize: 14, color: "#666", textAlign: "center", marginTop: 8 },
  referenceText: { fontSize: 13, color: "#94A3B8", textAlign: "center", marginTop: 6 },
  linkBtn: {
    marginTop: 16,
    alignSelf: "center",
    backgroundColor: "#00A8E8",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
  },
  linkBtnText: { color: "#fff", fontWeight: "700" },
  progressBarContainer: {
    height: 12,
    backgroundColor: "#E8F5E9",
    borderRadius: 6,
    overflow: "hidden",
    marginBottom: 16,
  },
  progressBarFill: { height: "100%", backgroundColor: "#4CAF50", borderRadius: 6 },
  fluencyText: { fontSize: 14, color: "#666" },
  soundsContainer: { gap: 12 },
  soundRow: { flexDirection: "row", flexWrap: "wrap", gap: 12, justifyContent: "center" },
  soundBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F5F5F5",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
    minWidth: 80,
  },
  soundText: { fontSize: 16, fontWeight: "600", color: "#333" },
  footer: {
    paddingHorizontal: 20,
    paddingBottom: 100,
    paddingTop: 16,
    backgroundColor: "#fff",
  },
  finishButton: {
    flexDirection: "row",
    backgroundColor: "#00A8E8",
    paddingVertical: 18,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
    shadowColor: "#00A8E8",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  finishButtonText: { fontSize: 16, fontWeight: "700", color: "#fff", letterSpacing: 1 },
  floatingButton: {
    position: "absolute",
    bottom: 120,
    right: 20,
    width: 60,
    height: 60,
    backgroundColor: "#E91E63",
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#E91E63",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
});
