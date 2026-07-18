import { Ionicons } from "@expo/vector-icons";
import { useAudioPlayer } from "expo-audio";
import { useRouter, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState, useRef, useEffect } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import ScreenWrapper from "../../../components/layout/ScreenWrapper";
import Button from "../../../components/ui/Button";
import SpeakingAvatar from "../../../components/therapy/SpeakingAvatar";
import { useAvatarType } from "../../../hooks/useAvatarType";
import { colors } from "../../../constants/colors";
import { spacing } from "../../../constants/spacing";
import { typography } from "../../../constants/typography";
import { useLang } from "../../../contexts/LanguageContext";
import { recordingsRepository } from "../../../services/recordings.repository";
import type { SpeechRecording } from "../../../types/recordings.types";
import { saveSession } from "../../../utils/therapy-sessions";

export default function VoiceRecordingScreen() {
  const router = useRouter();
  const { t } = useLang();
  const avatarType = useAvatarType();

  const [recordings, setRecordings] = useState<SpeechRecording[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [sessionStartTime] = useState(Date.now());

  // Create a single player that we'll reuse
  const currentPlayer = useAudioPlayer(undefined);

  // Load recordings from AsyncStorage on screen focus
  useFocusEffect(
    useCallback(() => {
      loadRecordings();
    }, []),
  );

  const loadRecordings = useCallback(async () => {
    try {
      setIsLoading(true);
      const all = await recordingsRepository.list();
      const voiceList = all.filter(
        (r) => r.source === "lets_talk" || r.source === "practice_voice",
      );
      setRecordings(voiceList);
    } catch (error) {
      console.error("Error loading recordings:", error);
      Alert.alert("Error", "Failed to load recordings");
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Monitor playback completion
  useEffect(() => {
    if (!currentPlayer.playing && playingId) {
      // Playback finished
      setPlayingId(null);
    }
  }, [currentPlayer.playing, playingId]);

  const playRecording = useCallback(
    (recording: SpeechRecording) => {
      try {
        if (playingId === recording.id) {
          // Stop playback
          currentPlayer.pause();
          setPlayingId(null);
          return;
        }

        // Replace with new audio and play
        currentPlayer.replace({ uri: recording.localAudioUri });
        currentPlayer.play();
        setPlayingId(recording.id);
      } catch (error) {
        console.error("Error playing recording:", error);
        Alert.alert("Error", "Failed to play recording");
        setPlayingId(null);
      }
    },
    [playingId, currentPlayer],
  );

  const deleteRecording = useCallback(
    async (id: string) => {
      Alert.alert(
        "Delete Recording",
        "Are you sure you want to delete this recording?",
        [
          { text: "Cancel", onPress: () => {} },
          {
            text: "Delete",
            onPress: async () => {
              try {
                await recordingsRepository.delete(id);
                await loadRecordings();
              } catch (error) {
                Alert.alert("Error", "Failed to delete recording");
              }
            },
            style: "destructive",
          },
        ],
      );
    },
    [recordings],
  );

  // Analytics calculations
  const analytics = useMemo(() => {
    if (recordings.length === 0) {
      return {
        totalRecordings: 0,
        averageRating: 0,
        highestRating: 0,
        lowestRating: 0,
        ratingDistribution: {},
        trend: "no-data",
      };
    }

    const rated = recordings.filter((r) => (r.rating ?? 0) > 0);
    const ratings = rated.map((r) => r.rating as number);
    const total = ratings.length;
    const sum = ratings.reduce((a, b) => a + b, 0);
    const average = sum / total;
    const highest = Math.max(...ratings);
    const lowest = Math.min(...ratings);

    const distribution = {
      5: ratings.filter((r) => r === 5).length,
      4: ratings.filter((r) => r === 4).length,
      3: ratings.filter((r) => r === 3).length,
      2: ratings.filter((r) => r === 2).length,
      1: ratings.filter((r) => r === 1).length,
    };

    // Determine trend (improvement over time)
    let trend = "stable";
    if (total >= 2) {
      const recentAvg =
        recordings
          .slice(0, Math.ceil(total / 2))
          .reduce((s, r) => s + r.rating, 0) / Math.ceil(total / 2);
      const olderAvg =
        recordings
          .slice(Math.ceil(total / 2))
          .reduce((s, r) => s + r.rating, 0) / Math.floor(total / 2);
      if (recentAvg > olderAvg) trend = "improving";
      else if (recentAvg < olderAvg) trend = "declining";
    }

    return {
      totalRecordings: total,
      averageRating: average.toFixed(1),
      highestRating: highest,
      lowestRating: lowest,
      ratingDistribution: distribution,
      trend,
    };
  }, [recordings]);

  const handleSaveAndContinue = useCallback(async () => {
    if (recordings.length > 0) {
      const duration = Math.floor((Date.now() - sessionStartTime) / 1000);
      const avgRating = parseFloat(analytics.averageRating as string) || 0;
      const score = Math.min(100, Math.round(avgRating * 20));

      await saveSession({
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

    router.push("/(app)/feedback" as any);
  }, [recordings.length, sessionStartTime, analytics, router]);

  const handleBack = useCallback(async () => {
    if (recordings.length > 0) {
      const duration = Math.floor((Date.now() - sessionStartTime) / 1000);
      const avgRating = parseFloat(analytics.averageRating as string) || 0;
      const score = Math.min(100, Math.round(avgRating * 20));

      await saveSession({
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

    router.push("/(app)/exercise" as any);
  }, [recordings.length, sessionStartTime, analytics, router]);

  const getRatingColor = (rating: number): string => {
    if (rating >= 4) return "#10B981";
    if (rating >= 3) return "#F59E0B";
    return "#EF4444";
  };

  return (
    <ScreenWrapper style={styles.screen}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.headerIconButton}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Voice Practice</Text>
        <View style={styles.headerRightSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <SpeakingAvatar
          state={playingId ? "listening" : "idle"}
          avatarType={avatarType}
          rectangular
          label={playingId ? "Playing recording..." : "Review your voice"}
          style={{ marginBottom: 8 }}
        />
        {/* Instruction Card */}
        <View style={styles.instructionCard}>
          <Text style={styles.instructionTitle}>🎤 Your Voice Recordings</Text>
          <Text style={styles.instructionText}>
            Review your saved recordings from the Let's Talk page here. Each
            recording is rated based on your feedback.
          </Text>
        </View>

        {/* CTA to Let's Talk page */}
        <TouchableOpacity
          style={styles.ctaCard}
          onPress={() => router.push("/(app)/communication" as any)}
        >
          <View style={styles.ctaContent}>
            <Ionicons name="mic" size={28} color={colors.white} />
            <Text style={styles.ctaText}>
              Go to Let's Talk to record new voice samples
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={24} color={colors.white} />
        </TouchableOpacity>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : recordings.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="mic-off" size={48} color={colors.textSecondary} />
            <Text style={styles.emptyStateTitle}>No Recordings Yet</Text>
            <Text style={styles.emptyStateText}>
              Go to "Let's Talk" and record some voice samples. They'll appear
              here!
            </Text>
          </View>
        ) : (
          <>
            {/* Analytics Section */}
            <View style={styles.analyticsCard}>
              <Text style={styles.analyticsTitle}>Your Progress</Text>

              <View style={styles.analyticsGrid}>
                <View style={styles.analyticsItem}>
                  <Text style={styles.analyticsLabel}>Total</Text>
                  <Text style={styles.analyticsValue}>
                    {analytics.totalRecordings}
                  </Text>
                </View>
                <View style={styles.analyticsItem}>
                  <Text style={styles.analyticsLabel}>Avg Rating</Text>
                  <Text
                    style={[
                      styles.analyticsValue,
                      {
                        color: getRatingColor(
                          parseFloat(analytics.averageRating as string),
                        ),
                      },
                    ]}
                  >
                    {analytics.averageRating} ⭐
                  </Text>
                </View>
                <View style={styles.analyticsItem}>
                  <Text style={styles.analyticsLabel}>Best</Text>
                  <Text style={[styles.analyticsValue, { color: "#10B981" }]}>
                    {analytics.highestRating} ⭐
                  </Text>
                </View>
              </View>

              {/* Trend Badge */}
              <View
                style={[
                  styles.trendBadge,
                  analytics.trend === "improving" && styles.trendBadgeGood,
                  analytics.trend === "declining" && styles.trendBadgeBad,
                ]}
              >
                <Ionicons
                  name={
                    analytics.trend === "improving"
                      ? "trending-up"
                      : analytics.trend === "declining"
                        ? "trending-down"
                        : "remove"
                  }
                  size={16}
                  color={
                    analytics.trend === "improving"
                      ? "#10B981"
                      : analytics.trend === "declining"
                        ? "#EF4444"
                        : "#6B7280"
                  }
                />
                <Text
                  style={[
                    styles.trendText,
                    analytics.trend === "improving" && { color: "#10B981" },
                    analytics.trend === "declining" && { color: "#EF4444" },
                  ]}
                >
                  {analytics.trend === "improving"
                    ? "Improving"
                    : analytics.trend === "declining"
                      ? "Declining"
                      : "Stable"}
                </Text>
              </View>

              {/* Rating Distribution */}
              <View style={styles.distributionContainer}>
                <Text style={styles.distributionTitle}>
                  Rating Distribution
                </Text>
                {[5, 4, 3, 2, 1].map((rating) => (
                  <View key={rating} style={styles.distributionRow}>
                    <Text style={styles.distributionLabel}>{rating} ⭐</Text>
                    <View style={styles.distributionBarContainer}>
                      <View
                        style={[
                          styles.distributionBar,
                          {
                            width: `${
                              analytics.totalRecordings > 0
                                ? ((analytics.ratingDistribution[
                                    rating as keyof typeof analytics.ratingDistribution
                                  ] || 0) /
                                    analytics.totalRecordings) *
                                  100
                                : 0
                            }%`,
                            backgroundColor: getRatingColor(rating),
                          },
                        ]}
                      />
                    </View>
                    <Text style={styles.distributionCount}>
                      {analytics.ratingDistribution[
                        rating as keyof typeof analytics.ratingDistribution
                      ] || 0}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Recordings List */}
            <Text style={styles.sectionTitle}>Recent Recordings</Text>
            <View style={styles.recordingsList}>
              {recordings.map((recording) => (
                <View key={recording.id} style={styles.recordingCard}>
                  <View style={styles.recordingCardLeft}>
                    <View
                      style={[
                        styles.recordingIconBox,
                        {
                          backgroundColor:
                            getRatingColor(recording.rating ?? 0) + "20",
                        },
                      ]}
                    >
                      <Ionicons
                        name="mic"
                        size={24}
                        color={getRatingColor(recording.rating ?? 0)}
                      />
                    </View>

                    <View style={styles.recordingInfo}>
                      <Text
                        style={styles.recordingTranscription}
                        numberOfLines={2}
                      >
                        "{recording.transcription}"
                      </Text>
                      <Text style={styles.recordingDate}>
                        {new Date(recording.createdAt).toLocaleString()}
                      </Text>

                      {/* Rating Stars */}
                      <View style={styles.recordingRatingStars}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Ionicons
                            key={star}
                            name={
                              (recording.rating ?? 0) >= star
                                ? "star"
                                : "star-outline"
                            }
                            size={14}
                            color={
                              (recording.rating ?? 0) >= star
                                ? "#F59E0B"
                                : "#D1D5DB"
                            }
                          />
                        ))}
                      </View>
                    </View>
                  </View>

                  <View style={styles.recordingActions}>
                    <TouchableOpacity
                      onPress={() => playRecording(recording)}
                      style={[
                        styles.playBtn,
                        playingId === recording.id && styles.playBtnActive,
                      ]}
                    >
                      <Ionicons
                        name={playingId === recording.id ? "pause" : "play"}
                        size={16}
                        color={colors.white}
                      />
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => deleteRecording(recording.id)}
                      style={styles.deleteBtn}
                    >
                      <Ionicons name="trash" size={16} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>

            {/* Action Buttons */}
            <Button
              title="Mark as Complete"
              onPress={handleSaveAndContinue}
              style={styles.completeButton}
            />
          </>
        )}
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
  ctaCard: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    padding: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
  },
  ctaContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  ctaText: {
    flex: 1,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.white,
  },
  loadingContainer: {
    height: 200,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: spacing.xxl,
  },
  emptyStateTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.text,
    marginTop: spacing.md,
  },
  emptyStateText: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    textAlign: "center",
    marginTop: spacing.sm,
    maxWidth: 280,
  },
  analyticsCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.lg,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 2,
  },
  analyticsTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.text,
    marginBottom: spacing.md,
  },
  analyticsGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  analyticsItem: {
    flex: 1,
    alignItems: "center",
    paddingVertical: spacing.md,
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
  },
  analyticsLabel: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  analyticsValue: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: colors.text,
  },
  trendBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: "#F3F4F6",
    borderRadius: 20,
    alignSelf: "flex-start",
    marginBottom: spacing.md,
  },
  trendBadgeGood: {
    backgroundColor: "#F0FDF4",
  },
  trendBadgeBad: {
    backgroundColor: "#FEF2F2",
  },
  trendText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    color: "#6B7280",
  },
  distributionContainer: {
    marginTop: spacing.lg,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
  },
  distributionTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.text,
    marginBottom: spacing.md,
  },
  distributionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    marginBottom: spacing.sm,
  },
  distributionLabel: {
    width: 40,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    color: colors.text,
  },
  distributionBarContainer: {
    flex: 1,
    height: 8,
    backgroundColor: "#E5E7EB",
    borderRadius: 4,
    overflow: "hidden",
  },
  distributionBar: {
    height: "100%",
    borderRadius: 4,
  },
  distributionCount: {
    width: 24,
    textAlign: "right",
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    color: colors.textSecondary,
  },
  sectionTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.text,
  },
  recordingsList: {
    gap: spacing.md,
  },
  recordingCard: {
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
  recordingCardLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  recordingIconBox: {
    width: 50,
    height: 50,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  recordingInfo: {
    flex: 1,
  },
  recordingTranscription: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.text,
    marginBottom: 4,
  },
  recordingDate: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  recordingRatingStars: {
    flexDirection: "row",
    gap: 2,
  },
  recordingActions: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  playBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  playBtnActive: {
    backgroundColor: "#F59E0B",
  },
  deleteBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#FEE2E2",
    alignItems: "center",
    justifyContent: "center",
  },
  completeButton: {
    marginTop: spacing.md,
  },
});
