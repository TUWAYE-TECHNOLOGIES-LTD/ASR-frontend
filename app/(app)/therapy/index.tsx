import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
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
import { LanguageDropdownModal } from "../../../components/LanguageDropdownModal";
import { FreemiumPaywall } from "../../../components/payment/FreemiumPaywall";
import PaymentModal from "../../../components/payment/PaymentModal";
import { TodaysPlanCard } from "../../../components/therapy/TodaysPlanCard";
import { useLang } from "../../../contexts/LanguageContext";
import { useFreemium } from "../../../hooks/useFreemium";
import {
  SpeechRating,
  averageRating,
  getRatings,
} from "../../../utils/ratings";
import {
  PracticeSession,
  avgScore,
  getSessions,
} from "../../../utils/sessions";
import {
  AssignedTask,
  getPatientTasks,
  markTaskCompleted,
} from "../../../utils/therapist";

const PHRASES_KEY = "quick_phrases";

function scoreColor(val: number) {
  if (val >= 80) return "#10B981";
  if (val >= 50) return "#F59E0B";
  return "#EF4444";
}

function ScoreBar({ value, color }: { value: number; color: string }) {
  return (
    <View style={styles.scoreBarTrack}>
      <View
        style={[
          styles.scoreBarFill,
          {
            width: `${Math.min(value, 100)}%` as any,
            backgroundColor: color,
          },
        ]}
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
      setAssignedTasks((prev) => prev.filter((t) => t.id !== taskId));
    }
  };

  const avg = averageRating(ratings);
  const scores = avgScore(sessions);

  const streak = useMemo(() => {
    if (!sessions.length) return 0;
    const sorted = [...sessions].sort(
      (a, b) =>
        new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime(),
    );
    let count = 0;
    let checkDate = new Date();
    checkDate.setHours(0, 0, 0, 0);

    for (const s of sorted) {
      const sDate = new Date(s.savedAt);
      sDate.setHours(0, 0, 0, 0);
      const diffDays = Math.round(
        (checkDate.getTime() - sDate.getTime()) / 86400000,
      );
      if (diffDays === 0 || diffDays === 1) {
        count++;
        checkDate = sDate;
      } else break;
    }
    return count;
  }, [sessions]);

  const thisWeek = useMemo(() => {
    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0, 0, 0, 0);
    return sessions.filter((s) => new Date(s.savedAt) >= startOfWeek).length;
  }, [sessions]);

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
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header Bar with Language Dropdown Modal */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.push("/(app)/home" as any)}
          style={styles.backBtn}
          accessibilityLabel="Go back to Home"
          accessibilityRole="button"
        >
          <Ionicons name="chevron-back" size={24} color="#64748B" />
        </TouchableOpacity>

        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle}>{t("therapy_header")}</Text>
          <Text style={styles.headerSub}>{t("therapy_sub")}</Text>
        </View>

        <LanguageDropdownModal />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Freemium Paywall Warning Banner */}
        {!hasFullAccess && (
          <FreemiumPaywall
            reason={reason}
            orgName={orgName}
            trialDaysLeft={trialDaysLeft}
          />
        )}

        {/* Hero Interactive Card */}
        <View style={styles.heroCard}>
          <View style={styles.heroBadge}>
            <Ionicons name="sparkles" size={14} color="#00A8E8" />
            <Text style={styles.heroBadgeText}>{t("therapy_hero_badge")}</Text>
          </View>

          <Text style={styles.heroTitle}>{t("therapy_hero_title")}</Text>
          <Text style={styles.heroSub}>
            {t("therapy_hero_desc")}
          </Text>

          <TouchableOpacity
            style={styles.startBtn}
            activeOpacity={0.85}
            onPress={() => {
              if (
                !hasFullAccess &&
                (reason === "org_expired" || reason === "individual_expired")
              ) {
                setShowPaywallModal(true);
              } else {
                router.push("/(app)/exercise" as any);
              }
            }}
          >
            <MaterialCommunityIcons name="play-circle" size={24} color="#FFFFFF" />
            <Text style={styles.startBtnText}>{t("therapy_start")}</Text>
          </TouchableOpacity>
        </View>

        {/* 4 Stats Chips */}
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statEmoji}>🔥</Text>
            <Text style={styles.statVal}>{streak}</Text>
            <Text style={styles.statLab}>{t("therapy_stat_streak")}</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statEmoji}>📅</Text>
            <Text style={styles.statVal}>{thisWeek}</Text>
            <Text style={styles.statLab}>{t("therapy_stat_week")}</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statEmoji}>🎯</Text>
            <Text style={styles.statVal}>{sessions.length}</Text>
            <Text style={styles.statLab}>{t("therapy_sessions")}</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statEmoji}>💬</Text>
            <Text style={styles.statVal}>{totalPhrases}</Text>
            <Text style={styles.statLab}>{t("therapy_stat_phrases")}</Text>
          </View>
        </View>

        {/* Assigned Therapist Tasks Section */}
        {assignedTasks.length > 0 && (
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <View style={[styles.iconBox, { backgroundColor: "#FFF7ED" }]}>
                <MaterialCommunityIcons
                  name="clipboard-list-outline"
                  size={22}
                  color="#F97316"
                />
              </View>
              <Text style={styles.cardHeaderTitle}>{t("therapy_assigned_title")}</Text>
            </View>

            <Text style={styles.taskSub}>
              {t("therapy_assigned_by")} {assignedTasks[0].therapist?.full_name || "your speech specialist"}:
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
                  <MaterialCommunityIcons name="check" size={20} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {/* Today's Adaptive Training Plan */}
        <TodaysPlanCard sessions={sessions} />

        {/* 2x2 Quick Module Grid */}
        <View style={styles.moduleSection}>
          <Text style={styles.sectionTitle}>{t("therapy_modules_title")}</Text>
          <View style={styles.moduleGrid}>
            <TouchableOpacity
              style={[styles.moduleCard, { backgroundColor: "#F0F9FF", borderColor: "#BAE6FD" }]}
              onPress={() => router.push("/(app)/practice/mouth" as any)}
            >
              <MaterialCommunityIcons name="face-recognition" size={28} color="#0284C7" />
              <Text style={styles.moduleTitle}>{t("therapy_module_mouth")}</Text>
              <Text style={styles.moduleSub}>{t("therapy_module_mouth_sub")}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.moduleCard, { backgroundColor: "#ECFDF5", borderColor: "#A7F3D0" }]}
              onPress={() => router.push("/(app)/practice/sound" as any)}
            >
              <MaterialCommunityIcons name="volume-high" size={28} color="#059669" />
              <Text style={styles.moduleTitle}>{t("exercise_sound")}</Text>
              <Text style={styles.moduleSub}>{t("therapy_module_sound_sub")}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.moduleCard, { backgroundColor: "#F5F3FF", borderColor: "#DDD6FE" }]}
              onPress={() => router.push("/(app)/practice/word" as any)}
            >
              <MaterialCommunityIcons name="text-box-outline" size={28} color="#7C3AED" />
              <Text style={styles.moduleTitle}>{t("therapy_module_word")}</Text>
              <Text style={styles.moduleSub}>{t("therapy_module_word_sub")}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.moduleCard, { backgroundColor: "#FFFBEB", borderColor: "#FDE68A" }]}
              onPress={() => router.push("/(app)/practice/music" as any)}
            >
              <MaterialCommunityIcons name="music-note" size={28} color="#D97706" />
              <Text style={styles.moduleTitle}>{t("exercise_music")}</Text>
              <Text style={styles.moduleSub}>{t("therapy_module_music_sub")}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Clinical Speech Metrics Card */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View style={[styles.iconBox, { backgroundColor: "#ECFDF5" }]}>
              <MaterialCommunityIcons
                name="chart-box-outline"
                size={22}
                color="#059669"
              />
            </View>
            <Text style={styles.cardHeaderTitle}>{t("therapy_progress")}</Text>
          </View>

          {sessions.length > 0 ? (
            <View style={{ gap: 14, marginTop: 6 }}>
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
            </View>
          ) : (
            <Text style={styles.emptyText}>{t("therapy_no_sessions")}</Text>
          )}

          {ratings.length > 0 && (
            <View style={styles.ratingSection}>
              <Text style={styles.ratingSectionLabel}>{t("therapy_speech_rating")}</Text>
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
                  {avg.toFixed(1)} / 5 ({ratings.length} ratings)
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* Weekly Trend Bar Chart */}
        {sessions.length > 0 && (
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <View style={[styles.iconBox, { backgroundColor: "#EFF6FF" }]}>
                <MaterialCommunityIcons
                  name="trending-up"
                  size={22}
                  color="#2563EB"
                />
              </View>
              <Text style={styles.cardHeaderTitle}>{t("therapy_weekly_trend")}</Text>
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
                          opacity: day.score > 0 ? 1 : 0.2,
                        },
                      ]}
                    />
                  </View>
                  <Text style={styles.chartDayLabel}>{day.label}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Paywall Modal */}
      {showPaywallModal && (
        <PaymentModal
          visible={showPaywallModal}
          onClose={() => setShowPaywallModal(false)}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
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
  scrollContent: { padding: 20, gap: 18 },

  /* Hero Card */
  heroCard: {
    backgroundColor: "#0F172A",
    borderRadius: 24,
    padding: 24,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  heroBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(0, 168, 232, 0.15)",
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 12,
  },
  heroBadgeText: { fontSize: 10, fontWeight: "800", color: "#00A8E8", letterSpacing: 0.5 },
  heroTitle: { fontSize: 22, fontWeight: "800", color: "#FFFFFF" },
  heroSub: { fontSize: 13, color: "#94A3B8", marginTop: 6, lineHeight: 20 },
  startBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#00A8E8",
    paddingVertical: 14,
    borderRadius: 16,
    marginTop: 18,
  },
  startBtnText: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },

  /* Stats Grid */
  statsGrid: {
    flexDirection: "row",
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  statEmoji: { fontSize: 18 },
  statVal: { fontSize: 18, fontWeight: "800", color: "#0F172A", marginTop: 4 },
  statLab: { fontSize: 10, fontWeight: "700", color: "#64748B", marginTop: 2 },

  /* Cards */
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  cardHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 14,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  cardHeaderTitle: { fontSize: 16, fontWeight: "800", color: "#0F172A" },

  /* Therapist Tasks */
  taskSub: { fontSize: 13, color: "#64748B", marginBottom: 12 },
  taskItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginBottom: 8,
    gap: 12,
  },
  taskType: { fontSize: 14, fontWeight: "800", color: "#0F172A" },
  taskRef: { fontSize: 12, color: "#00A8E8", fontWeight: "700", marginTop: 2 },
  taskNotes: { fontSize: 12, color: "#64748B", marginTop: 4 },
  taskCompleteBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#10B981",
    alignItems: "center",
    justifyContent: "center",
  },

  /* Modules Grid */
  moduleSection: { gap: 12 },
  sectionTitle: { fontSize: 17, fontWeight: "800", color: "#0F172A" },
  moduleGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  moduleCard: {
    width: "48%",
    padding: 16,
    borderRadius: 18,
    borderWidth: 1.5,
    gap: 4,
  },
  moduleTitle: { fontSize: 15, fontWeight: "800", color: "#0F172A", marginTop: 8 },
  moduleSub: { fontSize: 11, color: "#64748B", fontWeight: "600" },

  /* Progress Metrics */
  scoreRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  scoreLabel: { width: 110, fontSize: 13, fontWeight: "700", color: "#475569" },
  scoreBarTrack: {
    flex: 1,
    height: 8,
    backgroundColor: "#F1F5F9",
    borderRadius: 4,
    overflow: "hidden",
  },
  scoreBarFill: { height: "100%", borderRadius: 4 },
  scoreValue: { width: 44, fontSize: 13, fontWeight: "800", textAlign: "right" },
  emptyText: { fontSize: 13, color: "#94A3B8", textAlign: "center", paddingVertical: 10 },
  ratingSection: { marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: "#F1F5F9" },
  ratingSectionLabel: { fontSize: 13, fontWeight: "700", color: "#64748B", marginBottom: 6 },
  starsRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  avgText: { fontSize: 13, fontWeight: "700", color: "#475569", marginLeft: 8 },

  /* Chart */
  chartRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    height: 140,
    paddingTop: 20,
  },
  chartCol: { alignItems: "center", flex: 1 },
  chartPct: { fontSize: 10, fontWeight: "700", color: "#64748B", marginBottom: 6 },
  chartBarTrack: {
    width: 14,
    height: 80,
    backgroundColor: "#F1F5F9",
    borderRadius: 7,
    justifyContent: "flex-end",
    overflow: "hidden",
  },
  chartBarFill: { width: "100%", borderRadius: 7 },
  chartDayLabel: { fontSize: 11, fontWeight: "700", color: "#64748B", marginTop: 8 },
});
