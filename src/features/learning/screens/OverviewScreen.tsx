import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useIsFocused } from '@react-navigation/native';
import React, { useCallback, useContext, useEffect, useRef, useState } from "react";
import { LearningProfileContext } from '../components/ExperienceBoundary';
import { TourAnchor, useGuidedEntrySpotlight } from '../components/PracticeTour';
import { getDailyProgress, type DailyProgress } from "../../../../services/daily-progress.service";
import { subscribePracticeHistory } from '../../../../services/practice-attempts.repository';
import { subscribeLearning } from '../services/learning.repository';
import {
  Animated,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";
import { LanguageDropdownModal } from "../../../../components/LanguageDropdownModal";
import { useLang } from "../../../../contexts/LanguageContext";
import { getSupabase } from "../../../../lib/supabase";
import { fetchUserNotifications } from "../../../../services/notifications.service";
import { useAuthStore } from "../../../../store/auth.store";
import { openFeedbackForm } from "../../../../services/feedback_config.service";


const FALLBACK_TIPS = [
  "Practice just 5 minutes today for big results!",
  "Consistency is key to improving your speech.",
  "Take deep breaths before each practice session.",
  "Don't rush - focus on clear pronunciation.",
  "Use the AAC board to communicate when speaking feels tough.",
];

const LANGUAGES = [
  { code: "EN", name: "English", native: "English", icon: "earth" },
  { code: "LG", name: "Luganda", native: "Oluganda", icon: "map-marker-radius" },
  { code: "SW", name: "Kiswahili", native: "Kiswahili", icon: "compass" },
  { code: "NK", name: "Runyankole", native: "Orunyankore", icon: "tree", disabled: true },
  { code: "ACH", name: "Acholi / Luo", native: "Lwo", icon: "shield-star", disabled: true },
];

function AnimatedCard({
  style,
  onPress,
  children,
}: {
  style?: ViewStyle | ViewStyle[];
  onPress: () => void;
  children: React.ReactNode;
}) {
  const scale = useRef(new Animated.Value(1)).current;

  const onPressIn = () => {
    Animated.spring(scale, {
      toValue: 0.97,
      useNativeDriver: true,
      speed: 30,
    }).start();
  };

  const onPressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 20,
      bounciness: 8,
    }).start();
  };

  return (
    <Animated.View style={[style, { transform: [{ scale }] }]}>
      <TouchableOpacity
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        activeOpacity={1}
      >
        {children}
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function HomeScreen() {
  const focused = useIsFocused();
  const showGuidedEntry = useGuidedEntrySpotlight();
  const tourScroll = useRef<ScrollView>(null);
  const guidedEntryY = useRef(0);
  useEffect(() => {
    if (focused && showGuidedEntry) {
      tourScroll.current?.scrollTo({ y: Math.max(0, guidedEntryY.current - 24), animated: false });
    }
  }, [focused, showGuidedEntry]);
  const router = useRouter();
  const learner=useContext(LearningProfileContext);
  const communicationMode=learner?.intake?.status==='complete'?learner.intake.communication:'speech';
  const { t, lang, setLang } = useLang();
  const user = useAuthStore((s) => s.user);

  const [userName, setUserName] = useState<string>("");
  const [tips, setTips] = useState<string[]>(FALLBACK_TIPS);
  const [currentTipIndex, setCurrentTipIndex] = useState(0);
  const [langModalVisible, setLangModalVisible] = useState(false);
  const [hasUnreadNotifs, setHasUnreadNotifs] = useState(false);
  const [dailyProgress, setDailyProgress] = useState<DailyProgress | null>(null);
  const [progressError, setProgressError] = useState<string | null>(null);

  // Load real daily practice stats
  useFocusEffect(useCallback(() => {
    let active = true, ticket=0;
    const read=(refresh=false)=>{const request=++ticket;
      void getDailyProgress(refresh).then(value=>{if(active&&request===ticket){setDailyProgress(value);setProgressError(null);}})
        .catch(()=>{if(active&&request===ticket)setProgressError('Daily activity could not be loaded. Please retry.');});
    };
    read(true);
    const stopPractice=subscribePracticeHistory(()=>read()),stopLearning=subscribeLearning(()=>read());
    return () => { active = false;stopPractice();stopLearning(); };
  }, []));

  // Check unread notifications from Supabase database
  useEffect(() => {
    async function checkNotifications() {
      try {
        const notifs = await fetchUserNotifications();
        setHasUnreadNotifs(notifs.length > 0);
      } catch (err) {
        console.warn("Error checking notifications:", err);
      }
    }
    checkNotifications();
  }, []);

  // Never adopt the previous device user's unowned onboarding name.
  useEffect(() => {
    setUserName(user?.fullName?.split(" ")[0] ?? "");
  }, [user]);

  // Fetch dynamic tips from Supabase
  useEffect(() => {
    async function fetchTips() {
      try {
        const supabase = getSupabase();
        if (!supabase) return;

        const activeLang = lang || "EN";

        const { data, error } = await supabase
          .from("app_tips")
          .select("content")
          .eq("is_active", true)
          .in("language", [activeLang, "ALL"])
          .order("sort_order", { ascending: true });

        if (!error && data && data.length > 0) {
          const fetchedTips = data.map((item) => item.content);
          setTips(fetchedTips);
          setCurrentTipIndex(0);
        }
      } catch (err) {
        console.warn("Failed to fetch tips dynamically:", err);
      }
    }

    fetchTips();
  }, [lang]);

  // Rotate tips
  useEffect(() => {
    if (tips.length === 0) return;
    const interval = setInterval(() => {
      setCurrentTipIndex((prev) => (prev + 1) % tips.length);
    }, 4500);
    return () => clearInterval(interval);
  }, [tips.length]);

  // Get time of day greeting
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return t("home_greeting_morning");
    if (hour < 18) return t("home_greeting_afternoon");
    return t("home_greeting_evening");
  };

  const displayName = userName || (user?.fullName ? user.fullName.split(" ")[0] : t("home_fallback_name"));

  return (
    <View style={styles.container}>
      {/* Background ambient accents */}
      <View style={styles.blob1} />
      <View style={styles.blob2} />

      {/* Top Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TourAnchor id="settings" enabled={focused}><TouchableOpacity
            style={styles.avatarPill}
            hitSlop={4}
            onPress={() => router.push("/(app)/settings")}
            accessibilityRole="button"
            accessibilityLabel="Open Profile and Settings"
            accessibilityHint="View your personal details, preferences and sign-out option"
          >
            <MaterialCommunityIcons name="account-heart-outline" size={22} color="#00A8E8" />
          </TouchableOpacity></TourAnchor>
          <View style={styles.headerTextWrap}>
            <Text style={styles.greetingText}>{getGreeting()},</Text>
            <Text style={styles.userNameText}>{displayName} 👋</Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          {/* Language Selector Dropdown Button */}
          <TourAnchor id="language" enabled={focused}><LanguageDropdownModal /></TourAnchor>

          {/* Notifications button */}
          <TourAnchor id="notifications" enabled={focused}><Pressable
            style={({ pressed }) => [
              styles.notificationButton,
              { opacity: pressed ? 0.7 : 1 },
            ]}
            onPress={() => router.push("/(app)/notifications" as any)}
            accessibilityLabel="Notifications"
            accessibilityRole="button"
          >
            <Ionicons name="notifications-outline" size={20} color="#475569" />
            {hasUnreadNotifs && <View style={styles.notifBadgeDot} />}
          </Pressable></TourAnchor>
        </View>
      </View>

      <ScrollView
        ref={tourScroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Banner Card: Daily Speech Progress Dashboard */}
        {!!(progressError || dailyProgress?.syncError || dailyProgress?.pendingCount) && <Text accessibilityRole="alert">
          {progressError || dailyProgress?.syncError || `${dailyProgress?.pendingCount} activity update(s) waiting to sync.`}
        </Text>}
        <View style={styles.progressCard}>
          <View style={styles.progressHeaderRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.progressSub}>{t("home_daily_goal")}</Text>
              <Text style={styles.progressTitle}>{t("home_title")}</Text>
            </View>
            <TouchableOpacity style={styles.streakBadge} accessibilityRole="button" accessibilityLabel="View activity streak in Progress" onPress={()=>router.push('/(app)/progress')}>
              <Text style={styles.streakEmoji}>🔥</Text>
              <Text style={styles.streakText}>
                {dailyProgress
                  ? `${dailyProgress.streakDays} Day${dailyProgress.streakDays !== 1 ? "s" : ""} Streak`
                  : "— Streak"}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Quick Metrics Bar */}
          <View style={styles.metricsRow}>
            <TouchableOpacity style={styles.metricItem} accessibilityRole="button" accessibilityLabel="View and adjust daily practice time target" onPress={()=>router.push('/(app)/learning-setup')}>
              <Text style={styles.metricValue}>
                {dailyProgress
                  ? `${dailyProgress.minutesPracticed} / ${dailyProgress.minutesGoal}`
                  : "—"}
              </Text>
              <Text style={styles.metricLabel}>{t("home_min_practiced")}</Text>
            </TouchableOpacity>
            <View style={styles.metricDivider} />
            <TouchableOpacity style={styles.metricItem} accessibilityRole="button" accessibilityLabel="View today's transcript match in Progress" onPress={()=>router.push('/(app)/progress')}>
              <Text style={styles.metricValue}>
                {dailyProgress
                  ? dailyProgress.avgScore !== null
                    ? `${dailyProgress.avgScore}%`
                    : "—"
                  : "—"}
              </Text>
              <Text style={styles.metricLabel}>Transcript match</Text>
            </TouchableOpacity>
            <View style={styles.metricDivider} />
            <TouchableOpacity style={styles.metricItem} accessibilityRole="button" accessibilityLabel="View saved activities in Progress" onPress={()=>router.push('/(app)/progress')}>
              <Text style={styles.metricValue}>
                {dailyProgress
                  ? dailyProgress.tasksDone
                  : "—"}
              </Text>
              <Text style={styles.metricLabel}>Activities saved</Text>
            </TouchableOpacity>
          </View>

          {/* Progress Bar */}
          <View style={styles.progressBarBg} accessibilityRole="progressbar" accessibilityLabel="Daily practice time target"
            accessibilityValue={{min:0,max:100,now:dailyProgress?.progressPercent??0}}>
            <View
              style={[
                styles.progressBarFill,
                { width: `${dailyProgress?.progressPercent ?? 0}%` },
              ]}
            />
          </View>
        </View>

        {/* Dynamic Speech Tip Card */}
        <View style={styles.tipCard}>
          <View style={styles.tipIconWrap}>
            <MaterialCommunityIcons name="lightbulb-on" size={24} color="#D97706" />
          </View>
          <View style={styles.tipContent}>
            <Text style={styles.tipHeader}>{t("home_tip_header")}</Text>
            <Text style={styles.tipLabel}>{tips[currentTipIndex]}</Text>
            <View style={styles.tipIndicator}>
              {tips.map((_, index) => (
                <View
                  key={index}
                  style={[
                    styles.tipDot,
                    index === currentTipIndex && styles.tipDotActive,
                  ]}
                />
              ))}
            </View>
          </View>
        </View>

        {/* Primary Action Section */}
        <Text style={styles.sectionHeader}>{t("home_section_core")}</Text>

        {/* Add guided learning inside the established dashboard, without replacing it. */}
        <TourAnchor id="guided" enabled={focused} onLayout={({ nativeEvent: { layout } }) => {
          guidedEntryY.current = layout.y;
          if (focused && showGuidedEntry) tourScroll.current?.scrollTo({ y: Math.max(0, layout.y - 24), animated: false });
        }}><AnimatedCard style={[styles.card, styles.blueCard]} onPress={() => router.push("/(app)/learning-today")}>
          <View style={styles.cardInner}>
            <MaterialCommunityIcons name="book-open-outline" size={30} color="#FFFFFF" />
            <View style={styles.cardContent}>
              <Text style={styles.cardTitleWhite}>My guided practice</Text>
              <Text style={styles.cardDescWhite}>Adult and child activities, learning plans, progress and care feedback.</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#FFFFFF" />
          </View>
        </AnimatedCard>

        </TourAnchor>

        {/* Let's Talk & Symbol Board Card */}
        <AnimatedCard
          style={[styles.card, styles.greenCard]}
          onPress={() => router.push({pathname:'/(app)/communication',params:{mode:communicationMode}})}
        >
          <View style={styles.cardInner}>
            <View style={styles.cardIconBox}>
              <MaterialCommunityIcons name="microphone-outline" size={30} color="#FFFFFF" />
            </View>
            <View style={styles.cardContent}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Text style={styles.cardTitleWhite}>{t("home_lets_talk")}</Text>
                <View style={styles.miniTag}>
                  <Text style={styles.miniTagText}>AAC BOARD</Text>
                </View>
              </View>
              <Text style={styles.cardDescWhite}>
                {t("home_lets_talk_desc")}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="rgba(255,255,255,0.9)" />
          </View>
        </AnimatedCard>

        {/* Therapy Services & Exercises Card */}
        <AnimatedCard
          style={[styles.card, styles.blueCard]}
          onPress={() => router.push("/(app)/therapy" as any)}
        >
          <View style={styles.cardInner}>
            <View style={styles.cardIconBox}>
              <MaterialCommunityIcons name="medical-bag" size={30} color="#FFFFFF" />
            </View>
            <View style={styles.cardContent}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Text style={styles.cardTitleWhite}>{t("home_therapy")}</Text>
                <View style={styles.miniTagBlue}>
                  <Text style={styles.miniTagText}>TODAY&apos;S PLAN</Text>
                </View>
              </View>
              <Text style={styles.cardDescWhite}>
                {t("home_therapy_desc")}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="rgba(255,255,255,0.9)" />
          </View>
        </AnimatedCard>

        {/* Quick Practice Modules Shortcuts Grid */}
        <Text style={[styles.sectionHeader, { marginTop: 12 }]}>{t("home_section_quick")}</Text>

        <View style={styles.gridRow}>
          <TouchableOpacity
            style={styles.gridCard}
            onPress={() => router.push("/(app)/practice/sound" as any)}
            activeOpacity={0.8}
          >
            <View style={[styles.gridIconCircle, { backgroundColor: "#EFF6FF" }]}>
              <MaterialCommunityIcons name="waveform" size={24} color="#0284C7" />
            </View>
            <Text style={styles.gridCardTitle}>{t("home_sound_drill")}</Text>
            <Text style={styles.gridCardSub}>Phoneme /s/ /r/</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.gridCard}
            onPress={() => router.push("/(app)/practice/mindset" as any)}
            activeOpacity={0.8}
          >
            <View style={[styles.gridIconCircle, { backgroundColor: "#F5F3FF" }]}>
              <MaterialCommunityIcons name="brain" size={24} color="#8B5CF6" />
            </View>
            <Text style={styles.gridCardTitle}>{t("home_mindset")}</Text>
            <Text style={styles.gridCardSub}>{t("home_mindset_sub")}</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.gridRow, { marginTop: 12 }]}>
          <TouchableOpacity
            style={styles.gridCard}
            onPress={() => router.push("/(app)/practice/music" as any)}
            activeOpacity={0.8}
          >
            <View style={[styles.gridIconCircle, { backgroundColor: "#FEF2F2" }]}>
              <MaterialCommunityIcons name="music-note" size={24} color="#EF4444" />
            </View>
            <Text style={styles.gridCardTitle}>{t("home_music_singing")}</Text>
            <Text style={styles.gridCardSub}>{t("home_music_sub")}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.gridCard}
            onPress={() => router.push("/(app)/practice/breathing" as any)}
            activeOpacity={0.8}
          >
            <View style={[styles.gridIconCircle, { backgroundColor: "#ECFDF5" }]}>
              <MaterialCommunityIcons name="lungs" size={24} color="#10B981" />
            </View>
            <Text style={styles.gridCardTitle}>{t("exercise_breathing")}</Text>
            <Text style={styles.gridCardSub}>{t("home_breathing_sub")}</Text>
          </TouchableOpacity>
        </View>

        {/* Beta Feedback Card */}
        <TouchableOpacity
          style={styles.feedbackBanner}
          onPress={() => openFeedbackForm()}
          activeOpacity={0.85}
        >
          <View style={styles.feedbackIconBox}>
            <MaterialCommunityIcons name="comment-quote-outline" size={24} color="#0284C7" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.feedbackBannerTitle}>Testing Tuwaye AI?</Text>
            <Text style={styles.feedbackBannerSub}>
              Share your views, suggestions, or report any issues in our quick beta survey.
            </Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={20} color="#94A3B8" />
        </TouchableOpacity>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Floating Emergency Button */}
      <TouchableOpacity
        style={styles.floatingButton}
        onPress={() => router.push("/(app)/therapy/guardian" as any)}
        activeOpacity={0.85}
        accessibilityLabel="Emergency speed dial to therapist or guardian"
        accessibilityRole="button"
      >
        <Ionicons name="call" size={26} color="#FFFFFF" />
      </TouchableOpacity>

      {/* Professional Scalable Language Selection Modal */}
      <Modal
        visible={langModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setLangModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setLangModalVisible(false)}
        >
          <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Ionicons name="globe-outline" size={22} color="#0284C7" />
                <Text style={styles.modalTitle}>Choose App Language</Text>
              </View>
              <TouchableOpacity onPress={() => setLangModalVisible(false)} hitSlop={10}>
                <Ionicons name="close" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSub}>
              Select your preferred language for speech practice and interface prompts.
            </Text>

            <View style={styles.langList}>
              {LANGUAGES.map((item) => {
                const isSelected = lang === item.code;
                return (
                  <TouchableOpacity
                    key={item.code}
                    style={[
                      styles.langOptionCard,
                      isSelected && styles.langOptionSelected,
                      item.disabled && styles.langOptionDisabled,
                    ]}
                    disabled={item.disabled}
                    onPress={() => {
                      if (!item.disabled) {
                        setLang(item.code as any);
                        setLangModalVisible(false);
                      }
                    }}
                    activeOpacity={0.7}
                  >
                    <MaterialCommunityIcons
                      name={item.icon as any}
                      size={20}
                      color={isSelected ? "#0284C7" : item.disabled ? "#94A3B8" : "#64748B"}
                    />
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={[styles.langOptionName, isSelected && styles.langOptionNameSelected]}>
                        {item.name}
                      </Text>
                      <Text style={styles.langOptionNative}>{item.native}</Text>
                    </View>
                    {item.disabled ? (
                      <View style={styles.comingSoonBadge}>
                        <Text style={styles.comingSoonText}>SOON</Text>
                      </View>
                    ) : isSelected ? (
                      <Ionicons name="checkmark-circle" size={22} color="#0284C7" />
                    ) : (
                      <View style={styles.radioOutline} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  blob1: {
    position: "absolute",
    top: -80,
    right: -100,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: "rgba(0, 168, 232, 0.07)",
    pointerEvents: "none",
  },
  blob2: {
    position: "absolute",
    bottom: "25%",
    left: -80,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: "rgba(16, 185, 129, 0.06)",
    pointerEvents: "none",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "ios" ? 54 : 40,
    paddingBottom: 14,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  avatarPill: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F0F9FF",
    borderWidth: 1.5,
    borderColor: "#BAE6FD",
    justifyContent: "center",
    alignItems: "center",
  },
  headerTextWrap: {
    justifyContent: "center",
    flexShrink: 1,
  },
  greetingText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#64748B",
  },
  userNameText: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  langSelectorBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F0F9FF",
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#BAE6FD",
    gap: 4,
  },
  langSelectorText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#0284C7",
  },
  notificationButton: {
    width: 38,
    height: 38,
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  notifBadgeDot: {
    position: "absolute",
    top: 7,
    right: 7,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#EF4444",
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 30,
    width: "100%",
    maxWidth: 900,
    alignSelf: "center",
  },

  /* Daily Progress Dashboard Card */
  progressCard: {
    backgroundColor: "#0F172A",
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    ...Platform.select({
      ios: {
        shadowColor: "#0F172A",
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.15,
        shadowRadius: 10,
      },
      android: { elevation: 5 },
    }),
  },
  progressHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  progressSub: {
    fontSize: 10,
    fontWeight: "800",
    color: "#38BDF8",
    letterSpacing: 1,
  },
  progressTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: "#FFFFFF",
    marginTop: 2,
  },
  streakBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.12)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 4,
  },
  streakEmoji: {
    fontSize: 14,
  },
  streakText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#FDBA74",
  },
  metricsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 18,
    marginBottom: 14,
  },
  metricItem: {
    flex: 1,
    alignItems: "center",
  },
  metricValue: {
    fontSize: 17,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  metricLabel: {
    fontSize: 11,
    color: "#94A3B8",
    marginTop: 2,
  },
  metricDivider: {
    width: 1,
    height: 24,
    backgroundColor: "rgba(255,255,255,0.15)",
  },
  progressBarBg: {
    height: 6,
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: 3,
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    backgroundColor: "#38BDF8",
    borderRadius: 3,
  },

  /* Tip Card */
  tipCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFBEB",
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#FDE68A",
  },
  tipIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "#FEF3C7",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  tipContent: {
    flex: 1,
  },
  tipHeader: {
    fontSize: 10,
    fontWeight: "800",
    color: "#D97706",
    letterSpacing: 0.5,
  },
  tipLabel: {
    fontSize: 13,
    color: "#92400E",
    fontWeight: "600",
    lineHeight: 18,
    marginTop: 2,
  },
  tipIndicator: {
    flexDirection: "row",
    gap: 4,
    marginTop: 6,
  },
  tipDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(217, 119, 6, 0.25)",
  },
  tipDotActive: {
    backgroundColor: "#D97706",
    width: 10,
  },

  /* Sections */
  sectionHeader: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1E293B",
    marginBottom: 12,
  },

  /* Action Cards */
  card: {
    borderRadius: 20,
    marginBottom: 14,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
      },
      android: { elevation: 3 },
    }),
  },
  greenCard: {
    backgroundColor: "#10B981",
  },
  blueCard: {
    backgroundColor: "#0284C7",
  },
  cardInner: {
    flexDirection: "row",
    alignItems: "center",
    padding: 18,
    gap: 14,
  },
  cardIconBox: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  cardContent: {
    flex: 1,
  },
  cardTitleWhite: {
    fontSize: 18,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  miniTag: {
    backgroundColor: "rgba(255,255,255,0.25)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  miniTagBlue: {
    backgroundColor: "rgba(255,255,255,0.25)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  miniTagText: {
    fontSize: 9,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  cardDescWhite: {
    fontSize: 12,
    color: "rgba(255,255,255,0.9)",
    fontWeight: "500",
    marginTop: 4,
    lineHeight: 16,
  },

  /* Practice Grid */
  gridRow: {
    flexDirection: "row",
    gap: 12,
  },
  gridCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    alignItems: "flex-start",
  },
  gridIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  gridCardTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0F172A",
  },
  gridCardSub: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 2,
  },

  /* Floating Button */
  floatingButton: {
    position: "absolute",
    bottom: 24,
    right: 20,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: "#EF4444",
    justifyContent: "center",
    alignItems: "center",
    elevation: 6,
    ...Platform.select({
      ios: {
        shadowColor: "#EF4444",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 8,
      },
    }),
  },

  /* Language Modal Styles */
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 20,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.25,
        shadowRadius: 20,
      },
      android: { elevation: 10 },
    }),
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#0F172A",
  },
  modalSub: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 4,
    marginBottom: 16,
    lineHeight: 18,
  },
  langList: {
    gap: 10,
  },
  langOptionCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    padding: 14,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
  },
  langOptionSelected: {
    backgroundColor: "#F0F9FF",
    borderColor: "#0284C7",
  },
  langOptionDisabled: {
    opacity: 0.6,
    backgroundColor: "#F1F5F9",
  },
  langOptionName: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1E293B",
  },
  langOptionNameSelected: {
    color: "#0284C7",
  },
  langOptionNative: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 1,
  },
  radioOutline: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#CBD5E1",
  },
  comingSoonBadge: {
    backgroundColor: "#E2E8F0",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  comingSoonText: {
    fontSize: 9,
    fontWeight: "800",
    color: "#64748B",
  },
  feedbackBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 16,
    marginTop: 20,
    borderWidth: 1.5,
    borderColor: "#BAE6FD",
    gap: 14,
    shadowColor: "#0284C7",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  feedbackIconBox: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: "#F0F9FF",
    justifyContent: "center",
    alignItems: "center",
  },
  feedbackBannerTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#0369A1",
    marginBottom: 2,
  },
  feedbackBannerSub: {
    fontSize: 12,
    color: "#64748B",
    lineHeight: 16,
  },
});
