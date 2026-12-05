import { accountStorage } from '../../../services/account-storage';
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { refreshPracticeAttempts } from '../../../services/practice-attempts.repository';
import { practiceStreak } from '../../../services/practice-progress';
import { PracticeSyncStatus } from '../../../components/therapy/PracticeSyncStatus';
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
  attemptToSession,
  avgScore,
  getSessions,
} from "../../../utils/sessions";
import {
  AssignedTask,
  getPatientTasks,
  markTaskCompleted,
} from "../../../utils/therapist";

const PHRASES_KEY = "quick_phrases";

function ScoreBar({ value, color }: { value: number; color: string }) {
  return (
    <View style={styles.scoreBarTrack}>
      <View
        style={[
          styles.scoreBarFill,
          {
            width: `${Number.isFinite(value) ? Math.min(value, 100) : 0}%` as any,
            backgroundColor: color,
          },
        ]}
      />
    </View>
  );
}

export default function TherapyDashboard() {
  const router = useRouter();
  const { t, interfaceLang } = useLang();
  const dateLocale = { EN: "en-UG", LG: "lg-UG", SW: "sw-UG" }[interfaceLang];
  const { hasFullAccess, reason, orgName, trialDaysLeft } = useFreemium();
  const [showPaywallModal, setShowPaywallModal] = useState(false);
  const [ratings, setRatings] = useState<SpeechRating[]>([]);
  const [sessions, setSessions] = useState<PracticeSession[]>([]);
  const [totalPhrases, setTotalPhrases] = useState(0);
  const [assignedTasks, setAssignedTasks] = useState<AssignedTask[]>([]);
  const [historyFailed, setHistoryFailed] = useState<boolean | null>(null);
  const [streak, setStreak] = useState(0);

  useFocusEffect(useCallback(() => {
    let active = true;
    const storage = accountStorage();
    void Promise.all([getRatings(), storage.getItem(PHRASES_KEY), getPatientTasks(), refreshPracticeAttempts()])
      .then(async ([rs, raw, tasks, history]) => {
        const current = await getSessions();
        storage.assertCurrent();
        if (!active) return;
        setRatings(rs); setTotalPhrases(raw ? JSON.parse(raw).length : 0); setAssignedTasks(tasks); setSessions(current);
        setStreak(practiceStreak(history.attempts));
        setHistoryFailed(!!history.syncError);
      }).catch(() => { if (active) setHistoryFailed(true); });
    return () => { active = false; };
  }, []));

  const handleCompleteTask = async (taskId: string) => {
    const success = await markTaskCompleted(taskId);
    if (success) {
      setAssignedTasks((prev) => prev.filter((t) => t.id !== taskId));
    }
  };

  const avg = averageRating(ratings);
  const scores = avgScore(sessions);

  const thisWeek = useMemo(() => {
    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0, 0, 0, 0);
    return sessions.filter((s) => s.completed && new Date(s.savedAt) >= startOfWeek).length;
  }, [sessions]);

  const weeklyTrend = useMemo(() => {
    const days: { label: string; score: number | null }[] = [];
    const latestVersion = sessions.find(s => s.measurement === "transcript_match" && Number.isFinite(s.pronunciation))?.scoreVersion;
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dayStr = d.toDateString();
      const ds = sessions.filter(
        (s) => new Date(s.savedAt).toDateString() === dayStr,
      ).filter(s => s.measurement === 'transcript_match' && s.scoreVersion === latestVersion && Number.isFinite(s.pronunciation));
      const dayAvg = ds.length
        ? Math.round(
            ds.reduce((sum, s) => sum + (s.pronunciation ?? 0), 0) / ds.length,
          )
        : null;
      days.push({
        label: d.toLocaleDateString(dateLocale, { weekday: "short" }),
        score: dayAvg,
      });
    }
    return days;
  }, [dateLocale, sessions]);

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
        <TouchableOpacity accessibilityRole="button" style={styles.startBtn} onPress={()=>router.push('/(app)/learning-care')}>
          <Text style={styles.startBtnText}>Guided care, feedback and sharing</Text>
        </TouchableOpacity>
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
            <Text style={styles.statVal}>{sessions.filter(s => s.completed).length}</Text>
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
            <View style={styles.metrics}>
              <View style={styles.matchPanel}>
                <View style={styles.metricHeading}>
                  <Text style={styles.scoreLabel}>{t("therapy_match_average")}</Text>
                  {Number.isFinite(scores.pronunciation) && (
                    <Text style={styles.scoreValue}>{scores.pronunciation}%</Text>
                  )}
                </View>
                {Number.isFinite(scores.pronunciation) ? (
                  <ScoreBar value={scores.pronunciation} color="#0E7490" />
                ) : <Text style={styles.metricNote}>{t("therapy_no_comparable")}</Text>}
                <Text style={styles.metricNote}>{t("therapy_match_note")}</Text>
              </View>
              <View style={styles.fluencyRow}>
                <Text style={styles.scoreLabel}>{t("practice_fluency")}</Text>
                <Text style={styles.mutedValue}>{t("therapy_not_measured")}</Text>
              </View>
            </View>
          ) : historyFailed === false && <Text style={styles.emptyText}>{t("therapy_no_comparable")}</Text>}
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
          <PracticeSyncStatus compact loadFailed={historyFailed === true} onRefreshed={history => {
            setSessions(history.attempts.filter(a => a.activity === 'practice').map(attemptToSession));
            setStreak(practiceStreak(history.attempts));
            setHistoryFailed(!!history.syncError);
          }} />
        </View>

        {sessions.length > 0 && (
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <View style={[styles.iconBox, { backgroundColor: "#EFF6FF" }]}>
                <MaterialCommunityIcons name="trending-up" size={22} color="#2563EB" />
              </View>
              <Text style={styles.cardHeaderTitle}>{t("therapy_match_week")}</Text>
            </View>
            {weeklyTrend.some(day => day.score !== null) ? (
              <View style={styles.chartRow}>
                {weeklyTrend.map((day, i) => (
                  <View key={i} style={styles.chartCol}>
                    <Text style={styles.chartPct}>{day.score === null ? "—" : `${day.score}%`}</Text>
                    <View style={styles.chartBarTrack}>
                      {day.score !== null && <View style={[styles.chartBarFill,
                        { height: `${day.score}%`, backgroundColor: "#0E7490" }]} />}
                    </View>
                    <Text style={styles.chartDayLabel}>{day.label}</Text>
                  </View>
                ))}
              </View>
            ) : <Text style={styles.emptyText}>{t("therapy_no_week_scores")}</Text>}
          </View>
        )}
        {(sessions.length > 0 || historyFailed === false) && <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View style={[styles.iconBox, { backgroundColor: "#EFF6FF" }]}>
              <MaterialCommunityIcons name="history" size={22} color="#2563EB" />
            </View>
            <Text style={styles.cardHeaderTitle}>{t("therapy_recent_activity")}</Text>
          </View>
          {sessions.length === 0 && <Text style={styles.emptyText}>
            {t("therapy_no_sessions")}
          </Text>}
          {sessions.slice(0, 20).map(session => {
            const match = session.measurement === "transcript_match" ? session.transcriptAccuracy : undefined;
            const date = new Date(session.savedAt).toLocaleDateString(dateLocale, { day: "numeric", month: "short", year: "numeric" });
            return <TouchableOpacity key={session.id} accessibilityRole="button"
              onPress={() => router.push({ pathname: '/(app)/therapy/session-review', params: { sessionId: session.id } })}
              style={styles.activityRow} activeOpacity={0.7}>
              <View style={styles.activityText}>
                <Text numberOfLines={2} style={styles.activityTitle}>{session.reference.trim() || t("therapy_practice_attempt")}</Text>
                <Text style={styles.activityDate}>{date}</Text>
                <View style={styles.activityMeta}>
                  <Text style={styles.activityStatus}>{t(session.completed ? "therapy_attempt_done" : "therapy_attempt_unscored")}</Text>
                  {typeof match === "number" && Number.isFinite(match) && (
                    <Text style={styles.matchTag}>{t("therapy_match_label").replace("{score}", String(match))}</Text>
                  )}
                </View>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={22} color="#64748B" />
            </TouchableOpacity>;
          })}
        </View>}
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
  scrollContent: { padding: 20, gap: 18, width: '100%', maxWidth: 900, alignSelf: 'center' },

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
  cardHeaderTitle: { flexShrink: 1, fontSize: 16, fontWeight: "800", color: "#0F172A" },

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
  metrics: { marginTop: 14, gap: 12 },
  matchPanel: { padding: 14, gap: 10, borderRadius: 14, backgroundColor: "#F0F9FC" },
  metricHeading: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 },
  scoreLabel: { flexGrow: 1, flexShrink: 1, fontSize: 14, fontWeight: "700", color: "#1E293B" },
  metricNote: { fontSize: 12, lineHeight: 18, color: "#475569" },
  fluencyRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, paddingHorizontal: 2 },
  mutedValue: { fontSize: 13, color: "#475569", backgroundColor: "#F1F5F9", borderRadius: 8, paddingVertical: 4, paddingHorizontal: 8 },
  scoreBarTrack: {
    height: 8,
    backgroundColor: "#DCEBF0",
    borderRadius: 4,
    overflow: "hidden",
  },
  scoreBarFill: { height: "100%", borderRadius: 4 },
  scoreValue: { fontSize: 24, fontWeight: "800", color: "#155E75", fontVariant: ["tabular-nums"] },
  emptyText: { fontSize: 14, lineHeight: 21, color: "#475569", paddingTop: 12 },
  activityRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 13, borderTopWidth: 1, borderTopColor: "#E2E8F0", minHeight: 60 },
  activityText: { flex: 1, gap: 4 },
  activityTitle: { fontSize: 16, fontWeight: "700", color: "#0F172A" },
  activityDate: { fontSize: 13, color: "#475569" },
  activityMeta: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: 3 },
  activityStatus: { fontSize: 12, fontWeight: "600", color: "#475569" },
  matchTag: { fontSize: 12, fontWeight: "700", color: "#155E75", backgroundColor: "#E8F5F9", borderRadius: 8, paddingVertical: 4, paddingHorizontal: 8 },
  ratingSection: { marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: "#F1F5F9" },
  ratingSectionLabel: { fontSize: 13, fontWeight: "700", color: "#64748B", marginBottom: 6 },
  starsRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 4 },
  avgText: { fontSize: 13, fontWeight: "700", color: "#475569", marginLeft: 8 },

  /* Chart */
  chartRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    paddingTop: 16,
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
