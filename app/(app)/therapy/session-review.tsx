import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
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
import { sessionsRepository } from "../../../services/sessions.repository";
import type { PracticeSession } from "../../../utils/sessions";

function scoreColor(val: number) {
  if (val >= 80) return "#10B981";
  if (val >= 50) return "#F59E0B";
  return "#EF4444";
}

export default function SessionReviewScreen() {
  const router = useRouter();
  const { sessionId } = useLocalSearchParams<{ sessionId?: string }>();
  const [session, setSession] = useState<PracticeSession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadSession() {
      setLoading(true);
      try {
        const allSessions = await sessionsRepository.list();
        if (sessionId) {
          const match = allSessions.find((s) => s.id === sessionId);
          setSession(match || allSessions[0] || null);
        } else {
          setSession(allSessions[0] || null);
        }
      } catch (err) {
        console.error("Failed to load session review:", err);
      } finally {
        setLoading(false);
      }
    }
    loadSession();
  }, [sessionId]);

  const pronScore = session?.pronunciation ?? 0;
  const fluencyScore = session?.fluency ?? 0;
  const avgScore = Math.round((pronScore + fluencyScore) / 2);

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.push("/(app)/therapy" as any)}
          accessibilityLabel="Go back to therapy dashboard"
          accessibilityRole="button"
        >
          <MaterialCommunityIcons name="chevron-left" size={28} color="#1E293B" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Session Review</Text>
        <View style={{ width: 28 }} />
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#00A8E8" />
          <Text style={styles.loadingText}>Loading session results...</Text>
        </View>
      ) : !session ? (
        <View style={styles.centerContainer}>
          <MaterialCommunityIcons name="clipboard-text-outline" size={64} color="#94A3B8" />
          <Text style={styles.emptyTitle}>No Session Found</Text>
          <Text style={styles.emptySub}>
            Complete your first speech practice session to view detailed review and insights here.
          </Text>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => router.push("/(app)/practice" as any)}
            accessibilityLabel="Start practice session"
            accessibilityRole="button"
          >
            <Text style={styles.primaryButtonText}>Start Practice</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Session Info Card */}
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <MaterialCommunityIcons name="calendar" size={20} color="#3DC896" />
              <Text style={styles.infoLabel}>Date:</Text>
              <Text style={styles.infoValue}>
                {new Date(session.savedAt).toLocaleDateString(undefined, {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <MaterialCommunityIcons
                name="clock-outline"
                size={20}
                color="#3DC896"
              />
              <Text style={styles.infoLabel}>Time:</Text>
              <Text style={styles.infoValue}>
                {new Date(session.savedAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <MaterialCommunityIcons
                name="shape-outline"
                size={20}
                color="#3DC896"
              />
              <Text style={styles.infoLabel}>Exercise Type:</Text>
              <Text style={styles.infoValue}>
                {session.type.toUpperCase()} PRACTICE
              </Text>
            </View>
          </View>

          {/* Session Prompt & Transcription */}
          <Text style={styles.sectionTitle}>Target & Response</Text>
          <View style={styles.card}>
            <Text style={styles.cardSubTitle}>Target Reference</Text>
            <Text style={styles.topicText}>"{session.reference}"</Text>

            <View style={styles.divider} />

            <Text style={styles.cardSubTitle}>Transcribed Speech</Text>
            <Text style={styles.topicDescription}>
              "{session.transcription || "No audio transcription captured"}"
            </Text>
          </View>

          {/* Performance Score */}
          <Text style={styles.sectionTitle}>Performance Score</Text>
          <View style={styles.scoreCard}>
            <View style={[styles.scoreCircle, { backgroundColor: scoreColor(avgScore) + "1A" }]}>
              <Text style={[styles.scoreNumber, { color: scoreColor(avgScore) }]}>{avgScore}</Text>
              <Text style={[styles.scorePercent, { color: scoreColor(avgScore) }]}>%</Text>
            </View>
            <View style={styles.scoreDetails}>
              <View style={styles.scoreItem}>
                <MaterialCommunityIcons
                  name="check-circle"
                  size={18}
                  color={scoreColor(pronScore)}
                />
                <Text style={styles.scoreLabel}>Pronunciation: {pronScore}%</Text>
              </View>
              <View style={styles.scoreItem}>
                <MaterialCommunityIcons
                  name="speedometer"
                  size={18}
                  color={scoreColor(fluencyScore)}
                />
                <Text style={styles.scoreLabel}>Fluency: {fluencyScore}%</Text>
              </View>
              {session.overall && (
                <View style={styles.scoreItem}>
                  <MaterialCommunityIcons
                    name="certificate"
                    size={18}
                    color="#00A8E8"
                  />
                  <Text style={styles.scoreLabel}>Grade: {session.overall}</Text>
                </View>
              )}
            </View>
          </View>

          {/* Weak Sounds Breakdown */}
          {(session.weak_sounds ?? []).length > 0 && (
            <>
              <Text style={styles.sectionTitle}>Areas for Attention</Text>
              <View style={styles.card}>
                <Text style={styles.notesText}>
                  Sounds needing additional repetition:
                </Text>
                <View style={styles.chipRow}>
                  {session.weak_sounds.map((sound, idx) => (
                    <View key={idx} style={styles.soundChip}>
                      <Text style={styles.soundChipText}>{sound}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </>
          )}

          {/* Recommended Action */}
          <Text style={styles.sectionTitle}>Recommended Next Steps</Text>
          <View style={styles.card}>
            <View style={styles.nextStepItem}>
              <MaterialCommunityIcons
                name="numeric-1-circle"
                size={24}
                color="#00A8E8"
              />
              <Text style={styles.nextStepText}>
                {avgScore >= 80
                  ? "Great accuracy! Advance to sentence level exercises."
                  : "Practice weak sound targets in daily 5-minute warmups."}
              </Text>
            </View>
            <View style={styles.nextStepItem}>
              <MaterialCommunityIcons
                name="numeric-2-circle"
                size={24}
                color="#00A8E8"
              />
              <Text style={styles.nextStepText}>
                Review therapist assignments on your therapy dashboard
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => router.push("/(app)/therapy" as any)}
            accessibilityLabel="Return to Therapy Dashboard"
            accessibilityRole="button"
          >
            <Text style={styles.primaryButtonText}>Return to Dashboard</Text>
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  headerTitle: { fontSize: 20, fontWeight: "700", color: "#1E293B" },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 32,
  },
  loadingText: { marginTop: 12, fontSize: 15, color: "#64748B" },
  emptyTitle: { fontSize: 20, fontWeight: "700", color: "#1E293B", marginTop: 16 },
  emptySub: {
    fontSize: 14,
    color: "#64748B",
    textAlign: "center",
    marginTop: 8,
    lineHeight: 20,
  },
  scrollContent: { paddingHorizontal: 20, paddingTop: 20 },
  infoCard: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    gap: 10,
  },
  infoLabel: { fontSize: 14, fontWeight: "600", color: "#64748B" },
  infoValue: { fontSize: 14, fontWeight: "700", color: "#1E293B" },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#1E293B",
    marginBottom: 10,
    marginTop: 6,
  },
  card: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  cardSubTitle: { fontSize: 12, fontWeight: "700", color: "#94A3B8", textTransform: "uppercase" },
  topicText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1E293B",
    marginTop: 4,
    lineHeight: 22,
  },
  divider: { height: 1, backgroundColor: "#E2E8F0", marginVertical: 12 },
  topicDescription: { fontSize: 15, color: "#475569", marginTop: 4, fontStyle: "italic" },
  scoreCard: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    flexDirection: "row",
    alignItems: "center",
  },
  scoreCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  scoreNumber: { fontSize: 32, fontWeight: "800" },
  scorePercent: { fontSize: 14, fontWeight: "700" },
  scoreDetails: { flex: 1 },
  scoreItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
    gap: 8,
  },
  scoreLabel: { fontSize: 14, fontWeight: "600", color: "#1E293B" },
  notesText: { fontSize: 14, color: "#64748B", marginBottom: 10 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  soundChip: {
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FCA5A5",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  soundChipText: { fontSize: 13, fontWeight: "700", color: "#EF4444" },
  nextStepItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    gap: 12,
  },
  nextStepText: { fontSize: 14, fontWeight: "600", color: "#1E293B", flex: 1 },
  primaryButton: {
    backgroundColor: "#00A8E8",
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 10,
  },
  primaryButtonText: { color: "white", fontSize: 16, fontWeight: "700" },
});

