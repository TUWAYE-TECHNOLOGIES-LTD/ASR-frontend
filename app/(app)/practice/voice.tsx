import { captureAccount } from "../../../services/account-storage";
import { newAttemptId } from '../../../services/practice-attempts.repository';
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useAudioPlayer } from "expo-audio";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { LanguageDropdownModal } from "../../../components/LanguageDropdownModal";
import { colors } from "../../../constants/colors";
import { useLang } from "../../../contexts/LanguageContext";
import { recordingsRepository } from "../../../services/recordings.repository";
import type { SpeechRecording } from "../../../types/recordings.types";
import { saveSession } from "../../../utils/therapy-sessions";

export default function VoiceRecordingScreen() {
  const [sessionOwner] = useState(captureAccount);
  const [attemptId] = useState(newAttemptId);
  const router = useRouter();
  const { t, lang } = useLang();

  const [recordings, setRecordings] = useState<SpeechRecording[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [sessionStartTime] = useState(Date.now());

  // Create a single reusable audio player
  const currentPlayer = useAudioPlayer(undefined);

  // Load recordings on screen focus
  useFocusEffect(
    useCallback(() => {
      loadRecordings();
    }, [])
  );

  const loadRecordings = useCallback(async () => {
    try {
      setIsLoading(true);
      const all = await recordingsRepository.list();
      const voiceList = all.filter(
        (r) =>
          r.source === "lets_talk" ||
          r.source === "practice_voice" ||
          r.source === "practice_music"
      );
      setRecordings(voiceList);
    } catch (error) {
      console.error("Error loading recordings:", error);
      Alert.alert("Error", "Failed to load recordings");
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Monitor audio playback completion
  useEffect(() => {
    if (!currentPlayer.playing && playingId) {
      setPlayingId(null);
    }
  }, [currentPlayer.playing, playingId]);

  const playRecording = useCallback(
    (recording: SpeechRecording) => {
      try {
        if (playingId === recording.id) {
          currentPlayer.pause();
          setPlayingId(null);
          return;
        }

        currentPlayer.replace({ uri: recording.localAudioUri });
        currentPlayer.play();
        setPlayingId(recording.id);
      } catch (error) {
        console.error("Error playing recording:", error);
        Alert.alert("Error", "Failed to play recording");
        setPlayingId(null);
      }
    },
    [playingId, currentPlayer]
  );

  const deleteRecording = useCallback(
    async (id: string) => {
      Alert.alert(
        "Delete Recording",
        "Are you sure you want to delete this voice sample?",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Delete",
            style: "destructive",
            onPress: async () => {
              try {
                if (playingId === id) {
                  currentPlayer.pause();
                  setPlayingId(null);
                }
                await recordingsRepository.delete(id);
                setRecordings((prev) => prev.filter((r) => r.id !== id));
              } catch (error) {
                console.error("Error deleting recording:", error);
                Alert.alert("Deletion pending", "The recording is retained until deletion is confirmed. Retry when connected.");
                await loadRecordings();
              }
            },
          },
        ]
      );
    },
    [playingId, currentPlayer, loadRecordings]
  );

  // Compute speech progress analytics
  const analytics = useMemo(() => {
    if (recordings.length === 0) {
      return {
        totalRecordings: 0,
        averageRating: "0.0",
        highestRating: 0,
        lowestRating: 0,
        trend: "neutral",
      };
    }

    const total = recordings.length;
    const ratings = recordings.map((r) => r.rating ?? 0);
    const sum = ratings.reduce((a, b) => a + b, 0);
    const average = sum / total;
    const highest = Math.max(...ratings);
    const lowest = Math.min(...ratings);

    let trend = "stable";
    if (total >= 4) {
      const recentAvg =
        recordings
          .slice(0, Math.ceil(total / 2))
          .reduce((s, r) => s + (r.rating ?? 0), 0) / Math.ceil(total / 2);
      const olderAvg =
        recordings
          .slice(Math.ceil(total / 2))
          .reduce((s, r) => s + (r.rating ?? 0), 0) / Math.floor(total / 2);
      if (recentAvg > olderAvg) trend = "improving";
      else if (recentAvg < olderAvg) trend = "declining";
    }

    return {
      totalRecordings: total,
      averageRating: average.toFixed(1),
      highestRating: highest,
      lowestRating: lowest,
      trend,
    };
  }, [recordings]);

  const handleBack = useCallback(async () => {
    if (recordings.length > 0) {
      const duration = Math.floor((Date.now() - sessionStartTime) / 1000);
      const avgRating = parseFloat(analytics.averageRating as string) || 0;
      const score = Math.min(100, Math.round(avgRating * 20));

      await saveSession({
        ownerId: sessionOwner.owner, attemptId, language: lang,
        exerciseType: "voice",
        exerciseName: "Voice Recording Practice",
        date: new Date().toISOString(),
        duration,
        score,
        transcription: `${recordings.length} recording${
          recordings.length > 1 ? "s" : ""
        } - Avg Rating: ${analytics.averageRating} ⭐`,
        completed: true,
      });
    }

    router.back();
  }, [recordings.length, sessionStartTime, analytics, router, sessionOwner.owner, attemptId, lang]);

  const getRatingColor = (rating: number): string => {
    if (rating >= 4) return "#10B981";
    if (rating >= 3) return "#F59E0B";
    return "#EF4444";
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header aligned on single line */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => { void handleBack().catch(() => Alert.alert('Not saved', 'Your activity could not be saved. Please retry.')); }}
          style={styles.backBtn}
          hitSlop={10}
        >
          <Ionicons name="chevron-back" size={24} color="#64748B" />
        </TouchableOpacity>

        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle}>Voice Sample Library</Text>
          <Text style={styles.headerSub}>Auditory Feedback & Self-Monitoring</Text>
        </View>

        <LanguageDropdownModal />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Clinical Guidance Hero Card */}
        <View style={styles.heroCard}>
          <View style={styles.heroBadge}>
            <MaterialCommunityIcons name="microphone-outline" size={16} color="#00A8E8" />
            <Text style={styles.heroBadgeText}>SELF-MONITORING BIOFEEDBACK</Text>
          </View>
          <Text style={styles.heroTitle}>Listen & Audit Vocal Production</Text>
          <Text style={styles.heroDesc}>
            Listening to your recorded voice samples strengthens auditory feedback loops, allowing you to self-correct articulation and rate of speech.
          </Text>
        </View>

        {/* Record New Voice Samples CTA */}
        <TouchableOpacity
          style={styles.ctaCard}
          onPress={() => router.push("/(app)/communication" as any)}
          activeOpacity={0.85}
        >
          <View style={styles.ctaIconBox}>
            <Ionicons name="mic" size={24} color="#FFFFFF" />
          </View>
          <View style={styles.ctaTextWrap}>
            <Text style={styles.ctaTitle}>Record New Voice Sample</Text>
            <Text style={styles.ctaSub}>Go to Let&apos;s Talk communication board</Text>
          </View>
          <Ionicons name="chevron-forward" size={22} color="#FFFFFF" />
        </TouchableOpacity>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#00A8E8" />
          </View>
        ) : recordings.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="mic-off" size={48} color="#94A3B8" />
            <Text style={styles.emptyStateTitle}>No Voice Samples Yet</Text>
            <Text style={styles.emptyStateText}>
              Go to &quot;Let&apos;s Talk&quot; board and record your voice. Your samples will automatically appear here!
            </Text>
          </View>
        ) : (
          <>
            {/* Analytics Progress Grid */}
            <View style={styles.analyticsCard}>
              <Text style={styles.analyticsTitle}>Auditory Progress Metrics</Text>

              <View style={styles.analyticsGrid}>
                <View style={styles.analyticsItem}>
                  <Text style={styles.analyticsLabel}>Total Samples</Text>
                  <Text style={styles.analyticsValue}>{analytics.totalRecordings}</Text>
                </View>
                <View style={styles.analyticsItem}>
                  <Text style={styles.analyticsLabel}>Avg Rating</Text>
                  <Text
                    style={[
                      styles.analyticsValue,
                      {
                        color: getRatingColor(
                          parseFloat(analytics.averageRating as string)
                        ),
                      },
                    ]}
                  >
                    {analytics.averageRating} ⭐
                  </Text>
                </View>
                <View style={styles.analyticsItem}>
                  <Text style={styles.analyticsLabel}>Best Score</Text>
                  <Text style={[styles.analyticsValue, { color: "#10B981" }]}>
                    {analytics.highestRating} ⭐
                  </Text>
                </View>
              </View>
            </View>

            {/* Recordings Section Header */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recorded Voice Samples</Text>
              <Text style={styles.sectionCount}>{recordings.length} Saved</Text>
            </View>
            <TouchableOpacity onPress={async () => {
              try { await recordingsRepository.retrySync(); await loadRecordings(); }
              catch { Alert.alert('Sync unavailable', 'Device recordings are retained. Please retry.'); }
            }}><Text>Refresh / retry uploads and deletions</Text></TouchableOpacity>

            {/* Recordings List */}
            <View style={styles.recordingsList}>
              {recordings.map((recording) => {
                const isPlaying = playingId === recording.id;
                const rating = recording.rating ?? 0;

                return (
                  <View key={recording.id} style={styles.recordingCard}>
                    <Text>{recording.deletedAt ? 'Deletion pending' : recording.syncError || (recording.syncedAt ? 'Synced' : 'Saved on device; upload pending')}</Text>
                    <TouchableOpacity
                      style={[
                        styles.playBtn,
                        isPlaying && { backgroundColor: "#10B981" },
                      ]}
                      onPress={() => playRecording(recording)}
                      activeOpacity={0.8}
                    >
                      <Ionicons
                        name={isPlaying ? "pause" : "play"}
                        size={22}
                        color="#FFFFFF"
                      />
                    </TouchableOpacity>

                    <View style={styles.recordingInfo}>
                      <Text style={styles.recordingPhrase} numberOfLines={1}>
                        {recording.transcription || recording.referenceText || "Voice Sample"}
                      </Text>

                      <View style={styles.metaRow}>
                        <Text style={styles.recordingDate}>
                          {new Date(recording.createdAt).toLocaleDateString(undefined, {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </Text>

                        {rating > 0 && (
                          <View
                            style={[
                              styles.ratingBadge,
                              { backgroundColor: getRatingColor(rating) + "1A" },
                            ]}
                          >
                            <Text
                              style={[
                                styles.ratingBadgeText,
                                { color: getRatingColor(rating) },
                              ]}
                            >
                              {rating} ⭐
                            </Text>
                          </View>
                        )}
                      </View>
                    </View>

                    <TouchableOpacity
                      onPress={() => deleteRecording(recording.id)}
                      style={styles.deleteBtn}
                      hitSlop={8}
                    >
                      <Ionicons name="trash-outline" size={20} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          </>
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

  content: { padding: 20, paddingBottom: 40, gap: 16, width: '100%', maxWidth: 800, alignSelf: 'center' },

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

  /* CTA Card */
  ctaCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#00A8E8",
    padding: 16,
    borderRadius: 20,
    gap: 14,
    shadowColor: "#00A8E8",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  ctaIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  ctaTextWrap: { flex: 1 },
  ctaTitle: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
  ctaSub: { color: "#E0F2FE", fontSize: 12, marginTop: 2, fontWeight: "600" },

  /* Empty State */
  emptyState: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 32,
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  emptyStateTitle: { fontSize: 16, fontWeight: "800", color: "#0F172A" },
  emptyStateText: { fontSize: 13, color: "#64748B", textAlign: "center", lineHeight: 18 },

  /* Analytics Grid */
  analyticsCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 18,
    gap: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  analyticsTitle: { fontSize: 15, fontWeight: "800", color: "#0F172A" },
  analyticsGrid: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  analyticsItem: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    padding: 12,
    borderRadius: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  analyticsLabel: { fontSize: 11, fontWeight: "700", color: "#64748B" },
  analyticsValue: { fontSize: 16, fontWeight: "800", color: "#0F172A", marginTop: 4 },

  /* Section Header */
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 6,
  },
  sectionTitle: { fontSize: 16, fontWeight: "800", color: "#0F172A" },
  sectionCount: { fontSize: 12, fontWeight: "600", color: "#64748B" },

  /* Recordings List */
  recordingsList: { gap: 12 },
  recordingCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  playBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#00A8E8",
    alignItems: "center",
    justifyContent: "center",
  },
  recordingInfo: { flex: 1, gap: 4 },
  recordingPhrase: { fontSize: 15, fontWeight: "800", color: "#0F172A" },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  recordingDate: { fontSize: 12, color: "#64748B", fontWeight: "600" },
  ratingBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  ratingBadgeText: { fontSize: 11, fontWeight: "800" },
  deleteBtn: { padding: 8 },
});
