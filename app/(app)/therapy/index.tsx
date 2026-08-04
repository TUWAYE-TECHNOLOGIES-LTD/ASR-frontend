import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLang } from "../../../contexts/LanguageContext";
import { LanguageToggle } from "../../../components/LanguageToggle";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  getRatings,
  averageRating,
  SpeechRating,
} from "../../../utils/ratings";
import {
  getSessions,
  avgScore,
  PracticeSession,
} from "../../../utils/sessions";
import { getPatientTasks, AssignedTask, markTaskCompleted } from "../../../utils/therapist";
import { FreemiumPaywall } from "../../../components/payment/FreemiumPaywall";
import PaymentModal from "../../../components/payment/PaymentModal";
import { useFreemium, FREE_PHRASE_LIMIT } from "../../../hooks/useFreemium";

const PHRASES_KEY = "quick_phrases";

function scoreColor(val: number) {
  if (val >= 80) return "#10B981";
  if (val >= 50) return "#F59E0B";
  return "#EF4444";
}

function ScoreBar({ value, color }: { value: number; color: string }) {
  return (
    <View
      style={{
        height: 6,
        backgroundColor: "#E2E8F0",
        borderRadius: 3,
        overflow: "hidden",
        flex: 1,
      }}
    >
      <View
        style={{
          height: "100%",
          width: `${Math.min(value, 100)}%` as any,
          backgroundColor: color,
          borderRadius: 3,
        }}
      />
    </View>
  );
}

export default function TherapyDashboard() {
  const router = useRouter();
  const { t } = useLang();
  const { hasFullAccess, reason, orgName, trialDaysLeft } = useFreemium();
  const [showPaywallModal, setShowPaywallModal] = useState(false);
  const [ratings, setRatings] = useState<SpeechRating[]>([]);
  const [sessions, setSessions] = useState<PracticeSession[]>([]);
  const [selectedSession, setSelectedSession] = useState<string | null>(null);
  const [sessionLimit, setSessionLimit] = useState(8);
  const [totalPhrases, setTotalPhrases] = useState(0);
  const [assignedTasks, setAssignedTasks] = useState<AssignedTask[]>([]);

  const loadData = () => {
    getRatings().then(setRatings);
    getSessions().then(setSessions);
    AsyncStorage.getItem(PHRASES_KEY).then((raw) => {
      const list = raw ? JSON.parse(raw) : [];
      setTotalPhrases(list.length);
    });
    getPatientTasks().then(setAssignedTasks);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCompleteTask = async (taskId: string) => {
    const success = await markTaskCompleted(taskId);
    if (success) {
      setAssignedTasks(prev => prev.filter(t => t.id !== taskId));
    }
  };

  const avg = averageRating(ratings);
  const scores = avgScore(sessions);

  const streak = useMemo(() => {
    if (!sessions.length) return 0;
    const days = new Set(
      sessions.map((s) => new Date(s.savedAt).toDateString()),
    );
    let count = 0;
    const today = new Date();
    for (let i = 0; i < 30; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      if (days.has(d.toDateString())) count++;
      else if (i > 0) break;
    }
    return count;
  }, [sessions]);

  const thisWeek = useMemo(() => {
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return sessions.filter((s) => s.savedAt > weekAgo).length;
  }, [sessions]);

  const topWeakSounds = useMemo(() => {
    const counts: Record<string, number> = {};
    sessions.forEach((s) =>
      (s.weak_sounds ?? []).forEach((w) => {
        counts[w] = (counts[w] ?? 0) + 1;
      }),
    );
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([w]) => w);
  }, [sessions]);

  const recommendation = useMemo(() => {
    if (!topWeakSounds.length) return null;
    const s = topWeakSounds[0];
    if (
      s.includes("ng") ||
      s.includes("ny") ||
      s.includes("nasal") ||
      s.includes("palatal")
    )
      return {
        label: "Sound Practice",
        route: "/(app)/practice/sound",
        icon: "volume-high",
      };
    if (s.includes("double"))
      return {
        label: "Word Practice",
        route: "/(app)/practice/word",
        icon: "text",
      };
    return {
      label: "Sentence Practice",
      route: "/(app)/practice/sentence",
      icon: "document-text",
    };
  }, [topWeakSounds]);

  const weeklyTrend = useMemo(() => {
    const days: { label: string; score: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dayStr = d.toDateString();
      const ds = sessions.filter(
        (s) => new Date(s.savedAt).toDateString() === dayStr,
      );
      const dayAvg = ds.length
        ? Math.round(
          ds.reduce((sum, s) => sum + (s.pronunciation ?? 0), 0) / ds.length,
        )
        : 0;
      days.push({
        label: d.toLocaleDateString("en", { weekday: "short" }),
        score: dayAvg,
      });
    }
    return days;
  }, [sessions]);

  const maxTrend = Math.max(...weeklyTrend.map((d) => d.score), 1);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push("/(app)/home" as any)}>
          <MaterialCommunityIcons name="chevron-left" size={28} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("therapy_header")}</Text>
        <LanguageToggle />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {!hasFullAccess && (
          <FreemiumPaywall
            reason={reason}
            orgName={orgName}
            trialDaysLeft={trialDaysLeft}
          />
        )}

        <TouchableOpacity
          style={styles.startBtn}
          onPress={() => {
            if (!hasFullAccess && (reason === 'org_expired' || reason === 'individual_expired')) {
              setShowPaywallModal(true);
            } else {
              router.push("/(app)/exercise" as any);
            }
          }}
        >
          <MaterialCommunityIcons
            name="play-circle-outline"
            size={24}
            color="white"
          />
          <Text style={styles.startBtnText}>{t("therapy_start")}</Text>
        </TouchableOpacity>

        {assignedTasks.length > 0 && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={[styles.iconBox, { backgroundColor: "#FFF3E0" }]}>
                <MaterialCommunityIcons
                  name="clipboard-list-outline"
                  size={24}
                  color="#FF9800"
                />
              </View>
              <Text style={styles.cardLabel}>Therapist Tasks</Text>
            </View>
            <Text style={styles.weakSubtitle}>
              Tasks assigned by {assignedTasks[0].therapist?.full_name || "your therapist"}:
            </Text>
            {assignedTasks.map((task) => (
              <View key={task.id} style={styles.taskItem}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.taskType}>
                    {task.task_type.charAt(0).toUpperCase() + task.task_type.slice(1)} Practice
                  </Text>
                  <Text style={styles.taskRef}>{task.content_reference}</Text>
                  {task.notes ? (
                    <Text style={styles.taskNotes}>{task.notes}</Text>
                  ) : null}
                </View>
                <TouchableOpacity
                  style={styles.taskCompleteBtn}
                  onPress={() => handleCompleteTask(task.id)}
                >
                  <MaterialCommunityIcons name="check" size={20} color="white" />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {/* Stats row */}
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{streak}</Text>
            <Text style={styles.statLabel}>🔥 Day Streak</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{thisWeek}</Text>
            <Text style={styles.statLabel}>📅 This Week</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{sessions.length}</Text>
            <Text style={styles.statLabel}>🎯 Sessions</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{totalPhrases}</Text>
            <Text style={styles.statLabel}>💬 Phrases</Text>
          </View>
        </View>

        {/* Progress Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.iconBox, { backgroundColor: "#E8F5E9" }]}>
              <MaterialCommunityIcons
                name="chart-line"
                size={24}
                color="#4CAF50"
              />
            </View>
            <Text style={styles.cardLabel}>{t("therapy_progress")}</Text>
          </View>
          {sessions.length > 0 ? (
            <>
              <View style={styles.scoreRow}>
                <Text style={styles.scoreLabel}>
                  {t("practice_pronunciation")}
                </Text>
                <ScoreBar
                  value={scores.pronunciation}
                  color={scoreColor(scores.pronunciation)}
                />
                <Text
                  style={[
                    styles.scoreValue,
                    { color: scoreColor(scores.pronunciation) },
                  ]}
                >
                  {scores.pronunciation}%
                </Text>
              </View>
              <View style={styles.scoreRow}>
                <Text style={styles.scoreLabel}>{t("practice_fluency")}</Text>
                <ScoreBar
                  value={scores.fluency}
                  color={scoreColor(scores.fluency)}
                />
                <Text
                  style={[
                    styles.scoreValue,
                    { color: scoreColor(scores.fluency) },
                  ]}
                >
                  {scores.fluency}%
                </Text>
              </View>
            </>
          ) : (
            <Text style={styles.emptyText}>{t("therapy_no_sessions")}</Text>
          )}
          {ratings.length > 0 && (
            <View style={styles.ratingSection}>
              <Text style={styles.ratingSectionLabel}>Let's Talk Rating</Text>
              <View style={styles.starsRow}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <Ionicons
                    key={s}
                    name={s <= Math.round(avg) ? "star" : "star-outline"}
                    size={18}
                    color="#F59E0B"
                  />
                ))}
                <Text style={styles.avgText}>
                  {avg.toFixed(1)} / 5 ({ratings.length})
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* Weekly Trend */}
        {sessions.length > 0 && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={[styles.iconBox, { backgroundColor: "#EFF6FF" }]}>
                <MaterialCommunityIcons
                  name="trending-up"
                  size={24}
                  color="#3B82F6"
                />
              </View>
              <Text style={styles.cardLabel}>Weekly Trend</Text>
            </View>
            <View style={styles.chartRow}>
              {weeklyTrend.map((day, i) => (
                <View key={i} style={styles.chartCol}>
                  <Text style={styles.chartPct}>
                    {day.score > 0 ? `${day.score}%` : ""}
                  </Text>
                  <View style={styles.chartBarTrack}>
                    <View
                      style={[
                        styles.chartBarFill,
                        {
                          height: `${(day.score / maxTrend) * 100}%` as any,
                          backgroundColor: scoreColor(day.score),
                          opacity: day.score > 0 ? 1 : 0.15,
                        },
                      ]}
                    />
                  </View>
                  <Text style={styles.chartDay}>{day.label}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Focus Areas */}
        {topWeakSounds.length > 0 && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={[styles.iconBox, { backgroundColor: "#FEF2F2" }]}>
                <MaterialCommunityIcons
                  name="alert-circle-outline"
                  size={24}
                  color="#EF4444"
                />
              </View>
              <Text style={styles.cardLabel}>Focus Areas</Text>
            </View>
            <Text style={styles.weakSubtitle}>
              Sounds detected most often as weak:
            </Text>
            {topWeakSounds.map((s, i) => (
              <View key={i} style={styles.weakRow}>
                <Ionicons
                  name="volume-medium-outline"
                  size={16}
                  color="#EF4444"
                />
                <Text style={styles.weakText}>{s}</Text>
              </View>
            ))}
            {recommendation && (
              <TouchableOpacity
                style={styles.recommendBtn}
                onPress={() => router.push(recommendation.route as any)}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={recommendation.icon as any}
                  size={18}
                  color="white"
                />
                <Text style={styles.recommendText}>
                  Practice: {recommendation.label}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Past Sessions */}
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
          {sessions.length === 0 ? (
            <Text style={styles.emptyText}>{t("therapy_no_sessions")}</Text>
          ) : (
            <>
              {sessions.slice(0, sessionLimit).map((session) => (
                <TouchableOpacity
                  key={session.id}
                  style={styles.sessionItem}
                  onPress={() =>
                    setSelectedSession(
                      selectedSession === session.id ? null : session.id,
                    )
                  }
                  activeOpacity={0.7}
                >
                  <View
                    style={[
                      styles.sessionDot,
                      {
                        backgroundColor: scoreColor(session.pronunciation ?? 0),
                      },
                    ]}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.sessionTopic} numberOfLines={1}>
                      {session.reference}
                    </Text>
                    <Text style={styles.sessionDate}>
                      {new Date(session.savedAt).toLocaleDateString()} ·{" "}
                      {session.type}
                    </Text>
                    {selectedSession === session.id && (
                      <View style={styles.sessionDetail}>
                        <Text style={styles.detailLabel}>
                          You said:{" "}
                          <Text style={styles.detailValue}>
                            "{session.transcription || "—"}"
                          </Text>
                        </Text>
                        <View style={styles.detailScoreRow}>
                          <Text
                            style={[
                              styles.detailScore,
                              { color: scoreColor(session.pronunciation ?? 0) },
                            ]}
                          >
                            P: {session.pronunciation ?? 0}%
                          </Text>
                          <Text
                            style={[
                              styles.detailScore,
                              { color: scoreColor(session.fluency ?? 0) },
                            ]}
                          >
                            F: {session.fluency ?? 0}%
                          </Text>
                        </View>
                        <Text style={styles.detailOverall}>
                          {session.overall}
                        </Text>
                        {(session.weak_sounds ?? []).length > 0 && (
                          <Text style={styles.detailWeak}>
                            Weak: {session.weak_sounds.join(", ")}
                          </Text>
                        )}
                      </View>
                    )}
                  </View>
                  <Text
                    style={[
                      styles.sessionScoreText,
                      { color: scoreColor(session.pronunciation ?? 0) },
                    ]}
                  >
                    {session.pronunciation ?? 0}%
                  </Text>
                </TouchableOpacity>
              ))}
              {sessions.length > sessionLimit && (
                <TouchableOpacity
                  style={styles.loadMoreBtn}
                  onPress={() => setSessionLimit(sessionLimit + 8)}
                >
                  <Text style={styles.loadMoreText}>Load More Sessions</Text>
                </TouchableOpacity>
              )}
            </>
          )}
        </View>
      </ScrollView>

      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push("/(app)/therapy/guardian" as any)}
      >
        <MaterialCommunityIcons name="phone-outline" size={30} color="white" />
      </TouchableOpacity>

      <PaymentModal
        visible={showPaywallModal}
        onClose={() => setShowPaywallModal(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F0F7FF" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
  },
  headerTitle: { fontSize: 20, fontWeight: "700", color: "#1E293B" },
  scrollContent: { paddingHorizontal: 16, paddingBottom: 100 },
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
    fontSize: 20,
    fontWeight: "bold",
    marginLeft: 10,
  },
  statsRow: { flexDirection: "row", gap: 10, marginBottom: 16 },
  statBox: {
    flex: 1,
    backgroundColor: "white",
    borderRadius: 16,
    padding: 14,
    alignItems: "center",
    elevation: 2,
  },
  statValue: { fontSize: 24, fontWeight: "800", color: "#1E293B" },
  statLabel: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 4,
    textAlign: "center",
  },
  card: {
    backgroundColor: "white",
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    elevation: 2,
  },
  cardHeader: { flexDirection: "row", alignItems: "center", marginBottom: 14 },
  iconBox: { padding: 10, borderRadius: 12, marginRight: 12 },
  cardLabel: { fontSize: 16, fontWeight: "700", flex: 1, color: "#1E293B" },
  scoreRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 10,
  },
  scoreLabel: { fontSize: 12, color: "#64748B", width: 90 },
  scoreValue: {
    fontSize: 13,
    fontWeight: "700",
    width: 38,
    textAlign: "right",
  },
  emptyText: { fontSize: 13, color: "#94A3B8", fontStyle: "italic" },
  ratingSection: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  ratingSectionLabel: { fontSize: 12, color: "#64748B", marginBottom: 6 },
  starsRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  avgText: { fontSize: 12, color: "#64748B", marginLeft: 6 },
  chartRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    height: 90,
    gap: 6,
  },
  chartCol: { flex: 1, alignItems: "center" },
  chartPct: { fontSize: 9, color: "#64748B", marginBottom: 2 },
  chartBarTrack: {
    width: "100%",
    height: 60,
    backgroundColor: "#F1F5F9",
    borderRadius: 4,
    overflow: "hidden",
    justifyContent: "flex-end",
  },
  chartBarFill: { width: "100%", borderRadius: 4 },
  chartDay: { fontSize: 9, color: "#94A3B8", marginTop: 4 },
  weakSubtitle: { fontSize: 12, color: "#64748B", marginBottom: 8 },
  weakRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 6,
  },
  weakText: { fontSize: 13, color: "#EF4444" },
  recommendBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#3B82F6",
    borderRadius: 12,
    padding: 12,
    marginTop: 12,
  },
  recommendText: { color: "white", fontWeight: "700", fontSize: 14 },
  sessionItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
    gap: 10,
  },
  sessionDot: { width: 10, height: 10, borderRadius: 5, marginTop: 5 },
  sessionTopic: { fontSize: 14, fontWeight: "600", color: "#1E293B" },
  sessionDate: { fontSize: 11, color: "#94A3B8", marginTop: 2 },
  sessionScoreText: { fontSize: 13, fontWeight: "700" },
  sessionDetail: {
    marginTop: 8,
    backgroundColor: "#F8FAFC",
    borderRadius: 10,
    padding: 10,
  },
  detailLabel: { fontSize: 12, color: "#64748B", marginBottom: 4 },
  detailValue: { color: "#1E293B", fontStyle: "italic" },
  detailScoreRow: { flexDirection: "row", gap: 12, marginBottom: 4 },
  detailScore: { fontSize: 12, fontWeight: "600" },
  detailOverall: {
    fontSize: 12,
    fontWeight: "700",
    color: "#475569",
    marginBottom: 2,
  },
  detailWeak: { fontSize: 11, color: "#EF4444" },
  loadMoreBtn: {
    marginTop: 16,
    paddingVertical: 12,
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  loadMoreText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#29B6F6",
  },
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
  taskItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
    gap: 12,
  },
  taskType: {
    fontSize: 12,
    fontWeight: "700",
    color: "#FF9800",
    marginBottom: 4,
  },
  taskRef: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1E293B",
  },
  taskNotes: {
    fontSize: 13,
    color: "#64748B",
    fontStyle: "italic",
    marginTop: 4,
  },
  taskCompleteBtn: {
    backgroundColor: "#4CAF50",
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },
});
