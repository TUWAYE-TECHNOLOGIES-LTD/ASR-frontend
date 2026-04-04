import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLang } from "../../../contexts/LanguageContext";
import {
  getRecentSessions,
  getSessionStats,
  SessionStats,
  TherapySession,
} from "../../../utils/therapy-sessions";
import {
  getPendingAssignments,
  ExerciseAssignment,
  initializeDefaultAssignments,
} from "../../../utils/therapy-assignments";
import { useFocusEffect } from "expo-router";

export default function TherapyDashboard() {
  const router = useRouter();
  const { t } = useLang();
  const [stats, setStats] = useState<SessionStats | null>(null);
  const [recentSessions, setRecentSessions] = useState<TherapySession[]>([]);
  const [assignments, setAssignments] = useState<ExerciseAssignment[]>([]);

  const loadData = async () => {
    // Initialize default assignments if first time
    await initializeDefaultAssignments();

    // Load stats and sessions
    const [sessionStats, sessions, pendingAssignments] = await Promise.all([
      getSessionStats(),
      getRecentSessions(5),
      getPendingAssignments(),
    ]);

    setStats(sessionStats);
    setRecentSessions(sessions);
    setAssignments(pendingAssignments);
  };

  // Reload data when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadData();
    }, []),
  );

  const progressPercentage = stats ? stats.completionRate : 0;

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <MaterialCommunityIcons name="chevron-left" size={28} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("therapy_header")}</Text>
        <MaterialCommunityIcons name="dots-grid" size={28} color="#94A3B8" />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Start Therapy Button */}
        <TouchableOpacity
          style={styles.startBtn}
          onPress={() => router.push("/(app)/exercise" as any)}
        >
          <MaterialCommunityIcons
            name="play-circle-outline"
            size={24}
            color="white"
          />
          <Text style={styles.startBtnText}>{t("therapy_start")}</Text>
        </TouchableOpacity>

        <Text style={styles.sectionTitle}>{t("therapy_journey")}</Text>

        {/* My Progress Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.iconBox, { backgroundColor: "#E8F5E9" }]}>
              <MaterialCommunityIcons name="pulse" size={24} color="#4CAF50" />
            </View>
            <Text style={styles.cardLabel}>{t("therapy_progress")}</Text>
            <MaterialCommunityIcons
              name="chart-line"
              size={40}
              color="#4CAF50"
              style={styles.miniChart}
            />
          </View>
          <View style={styles.progressContainer}>
            <View style={styles.progressBarBackground}>
              <View
                style={[
                  styles.progressBarFill,
                  { width: `${progressPercentage}%` },
                ]}
              />
            </View>
            <View style={styles.progressLabels}>
              <Text style={styles.progressPercent}>{progressPercentage}%</Text>
              <Text style={styles.progressLabel}>
                {stats?.totalSessions || 0} sessions · {stats?.avgScore || 0}%
                avg
              </Text>
            </View>
          </View>
          {stats && stats.streak > 0 && (
            <View style={styles.streakBadge}>
              <MaterialCommunityIcons name="fire" size={16} color="#F97316" />
              <Text style={styles.streakText}>{stats.streak} day streak!</Text>
            </View>
          )}
        </View>

        {/* Assigned Exercises Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.iconBox, { backgroundColor: "#E8F5E9" }]}>
              <MaterialCommunityIcons
                name="format-list-bulleted"
                size={24}
                color="#4CAF50"
              />
            </View>
            <Text style={styles.cardLabel}>{t("therapy_assigned")}</Text>
          </View>

          {assignments.length === 0 ? (
            <Text style={styles.emptyText}>
              No assignments yet. Start practicing to get personalized
              exercises!
            </Text>
          ) : (
            assignments.map((assignment) => (
              <TouchableOpacity
                key={assignment.id}
                style={styles.exerciseItem}
                onPress={() => {
                  // Navigate to specific practice screen based on type
                  router.push(
                    `/(app)/practice/${assignment.exerciseType}` as any,
                  );
                }}
              >
                <MaterialCommunityIcons
                  name="checkbox-marked-circle-outline"
                  size={24}
                  color="#00A8E8"
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.exerciseText}>
                    {assignment.exerciseName}
                  </Text>
                  {assignment.goal && (
                    <Text style={styles.exerciseGoal}>{assignment.goal}</Text>
                  )}
                </View>
                <MaterialCommunityIcons
                  name="chevron-right"
                  size={20}
                  color="#94A3B8"
                />
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* Past Sessions Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.iconBox, { backgroundColor: "#E8F5E9" }]}>
              <MaterialCommunityIcons
                name="history"
                size={24}
                color="#4CAF50"
              />
            </View>
            <Text style={styles.cardLabel}>{t("therapy_past")}</Text>
          </View>

          {recentSessions.length === 0 ? (
            <Text style={styles.emptyText}>
              No sessions yet. Start your therapy journey!
            </Text>
          ) : (
            recentSessions.map((session) => {
              const sessionDate = new Date(session.date);
              const formattedDate = sessionDate.toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              });
              const formattedTime = sessionDate.toLocaleTimeString("en-US", {
                hour: "numeric",
                minute: "2-digit",
              });

              return (
                <View key={session.id} style={styles.sessionItem}>
                  <View
                    style={[styles.iconBox, { backgroundColor: "#E8F5E9" }]}
                  >
                    <MaterialCommunityIcons
                      name="calendar-outline"
                      size={20}
                      color="#4CAF50"
                    />
                  </View>
                  <View style={styles.sessionInfo}>
                    <Text style={styles.sessionTopic}>
                      {session.exerciseName}
                    </Text>
                    <Text style={styles.sessionDate}>
                      {formattedDate} | {formattedTime} · Score: {session.score}
                      %
                    </Text>
                  </View>
                  <View style={styles.scoreCircle}>
                    <Text style={styles.scoreText}>{session.score}%</Text>
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push("/(app)/therapy/guardian" as any)}
      >
        <MaterialCommunityIcons name="phone-outline" size={30} color="white" />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#E3F2FD" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
  },
  headerTitle: { fontSize: 20, fontWeight: "700", color: "#1E293B" },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 100 },
  startBtn: {
    backgroundColor: "#29B6F6",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    padding: 18,
    borderRadius: 15,
    marginVertical: 10,
    elevation: 4,
  },
  startBtnText: {
    color: "white",
    fontSize: 22,
    fontWeight: "bold",
    marginLeft: 10,
  },
  sectionTitle: { fontSize: 20, fontWeight: "700", marginVertical: 20 },
  card: {
    backgroundColor: "white",
    borderRadius: 25,
    padding: 20,
    marginBottom: 20,
    elevation: 2,
  },
  cardHeader: { flexDirection: "row", alignItems: "center", marginBottom: 15 },
  iconBox: { padding: 10, borderRadius: 12, marginRight: 15 },
  cardLabel: { fontSize: 18, fontWeight: "700", flex: 1 },
  miniChart: { opacity: 0.6 },
  progressContainer: { marginTop: 10 },
  progressBarBackground: {
    height: 10,
    backgroundColor: "#F1F5F9",
    borderRadius: 5,
    overflow: "hidden",
  },
  progressBarFill: { height: "100%", backgroundColor: "#29B6F6" },
  progressLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 5,
  },
  progressPercent: { fontSize: 12, color: "#64748B" },
  progressLabel: { fontSize: 11, color: "#94A3B8" },
  streakBadge: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
    backgroundColor: "#FFF7ED",
    padding: 8,
    borderRadius: 8,
    alignSelf: "flex-start",
  },
  streakText: {
    fontSize: 13,
    color: "#F97316",
    fontWeight: "600",
    marginLeft: 5,
  },
  exerciseItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  exerciseText: { fontSize: 16, color: "#334155", fontWeight: "600" },
  exerciseGoal: { fontSize: 12, color: "#94A3B8", marginTop: 2 },
  emptyText: {
    fontSize: 14,
    color: "#94A3B8",
    textAlign: "center",
    paddingVertical: 20,
  },
  scoreCircle: {
    backgroundColor: "#E8F5E9",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  scoreText: { fontSize: 14, color: "#4CAF50", fontWeight: "700" },
  sessionItem: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 10,
  },
  sessionInfo: { flex: 1 },
  sessionTopic: { fontSize: 16, fontWeight: "600" },
  sessionDate: { fontSize: 12, color: "#94A3B8" },
  reviewBtn: {
    backgroundColor: "#29B6F6",
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 10,
  },
  reviewText: { color: "white", fontWeight: "bold" },
  fab: {
    position: "absolute",
    bottom: 30,
    right: 30,
    backgroundColor: "#F06292",
    width: 65,
    height: 65,
    borderRadius: 33,
    justifyContent: "center",
    alignItems: "center",
    elevation: 8,
  },
});
