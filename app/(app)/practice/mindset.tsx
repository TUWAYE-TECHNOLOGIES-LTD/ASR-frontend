import { accountStorage } from '../../../services/account-storage';
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { LanguageDropdownModal } from "../../../components/LanguageDropdownModal";
import { useLang } from "../../../contexts/LanguageContext";
import { speakText, stopSpeech } from '../../../utils/tts';

const ANXIETY_KEY = "user_daily_anxiety";
const FEAR_HIERARCHY_KEY = "user_fear_hierarchy";

type MindsetTab = "anxiety" | "fear" | "affirmations" | "challenges";

const FEAR_SITUATIONS = [
  { id: "alone", label: "Practicing speech alone at home", level: 1, desc: "Low Pressure" },
  { id: "family", label: "Talking with close family members", level: 2, desc: "Safe Environment" },
  { id: "friend", label: "1-on-1 conversation with a trusted friend", level: 3, desc: "Mild Pressure" },
  { id: "shop", label: "Ordering food or asking for help in a shop", level: 4, desc: "Real-World Task" },
  { id: "phone", label: "Making a short phone call to ask for info", level: 5, desc: "High Pressure" },
  { id: "group", label: "Speaking in a meeting or group of 3+ people", level: 6, desc: "Challenge" },
];

const AFFIRMATIONS = {
  EN: [
    "My words are valuable, and I take my time to speak.",
    "Breathe, pause, and express myself with confidence.",
    "It is okay to pause. Speed is not fluency.",
    "I am growing clearer and stronger every single day.",
  ],
  LG: [
    "Ebigambo byange bikulu, era nsoma mu mpola.",
    "Wummula, faako okwogera mu bwesige.",
    "Kikirizibwa okuyimiriramu. Okwanguha si kwo kwogera obulungi.",
    "Buli lunaku nnyongera okutegekerera no okubeera n'amaanyi.",
  ],
  SW: [
    "Maneno yangu ni ya thamani, na ninachukua muda wangu kuongea.",
    "Pumzika, simama, na ujieleze kwa kujiamini.",
    "Ni sawa kusimama kidogo. Kasi siyo ufasaha.",
    "Ninakua kwa uwazi na nguvu kila siku.",
  ],
};

const CHALLENGES = [
  { id: "c1", title: "Say Hello to 1 New Person", desc: "Greet a neighbour, shopkeeper, or colleague out loud today." },
  { id: "c2", title: "Order Food or Drink Verbally", desc: "Order your meal or tea by speaking directly instead of pointing." },
  { id: "c3", title: "Practice 1 Intentional Pause", desc: "When asked a question today, take a full 2-second breath before answering." },
];

export default function MindsetPracticeScreen() {
  const AsyncStorage = accountStorage();
  const router = useRouter();
  const { lang } = useLang();
  const [activeTab, setActiveTab] = useState<MindsetTab>("anxiety");

  const [anxietyScore, setAnxietyScore] = useState<number | null>(null);
  const [completedFearIds, setCompletedFearIds] = useState<string[]>([]);
  const [completedChallengeIds, setCompletedChallengeIds] = useState<string[]>([]);
  const [currentAffirmationIdx, setCurrentAffirmationIdx] = useState<number>(0);
  const [isSpeakingAffirmation, setIsSpeakingAffirmation] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  useFocusEffect(useCallback(() => () => stopSpeech(),[]));

  useEffect(() => {
    async function loadData() {
      try {
        const rawAnxiety = await AsyncStorage.getItem(ANXIETY_KEY);
        if (rawAnxiety) setAnxietyScore(parseInt(rawAnxiety, 10));

        const rawFear = await AsyncStorage.getItem(FEAR_HIERARCHY_KEY);
        if (rawFear) setCompletedFearIds(JSON.parse(rawFear));
      } catch (err) {
        console.error("Failed to load mindset data:", err);
      }
    }
    loadData();
  }, []);

  const handleSaveAnxiety = async (val: number) => {
    setAnxietyScore(val);
    await AsyncStorage.setItem(ANXIETY_KEY, val.toString());
  };

  const handleToggleFear = async (id: string) => {
    const updated = completedFearIds.includes(id)
      ? completedFearIds.filter((f) => f !== id)
      : [...completedFearIds, id];
    setCompletedFearIds(updated);
    await AsyncStorage.setItem(FEAR_HIERARCHY_KEY, JSON.stringify(updated));
  };

  const handleToggleChallenge = (id: string) => {
    if (completedChallengeIds.includes(id)) {
      setCompletedChallengeIds(completedChallengeIds.filter((c) => c !== id));
    } else {
      setCompletedChallengeIds([...completedChallengeIds, id]);
    }
  };

  const currentAffirmations = AFFIRMATIONS[lang as keyof typeof AFFIRMATIONS] || AFFIRMATIONS.EN;
  const activeAffirmationText = currentAffirmations[currentAffirmationIdx];

  const handleSpeakAffirmation = async () => {
    setIsSpeakingAffirmation(true);
    setSpeechError(null);
    try {
      const backendLang = lang === "LG" ? "lug" : lang === "SW" ? "sw" : "en";
      await speakText(activeAffirmationText, backendLang,{ scope:'exercise',onDone:() => setIsSpeakingAffirmation(false),onError:error => setSpeechError(error.message) });
    } catch {
      setSpeechError('Audio could not play. Please retry.');
      setIsSpeakingAffirmation(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {!!speechError && <Text accessibilityRole="alert">{speechError}</Text>}
      {/* Header aligned on single line */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          hitSlop={10}
        >
          <Ionicons name="chevron-back" size={24} color="#64748B" />
        </TouchableOpacity>

        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle}>Confidence & Mindset</Text>
          <Text style={styles.headerSub}>Desensitization & Self-Efficacy</Text>
        </View>

        <LanguageDropdownModal />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Clinical Guidance Hero Card */}
        <View style={styles.heroCard}>
          <View style={styles.heroBadge}>
            <MaterialCommunityIcons name="heart-pulse" size={16} color="#00A8E8" />
            <Text style={styles.heroBadgeText}>PSYCHOLOGICAL SPEECH SUPPORT</Text>
          </View>
          <Text style={styles.heroTitle}>Conquer Speech Anxiety</Text>
          <Text style={styles.heroDesc}>
            Systematic desensitization helps reduce situational fear, lower throat muscle tension, and build confidence in real-world speaking tasks.
          </Text>
        </View>

        {/* Navigation Tabs */}
        <View style={styles.tabRow}>
          {(["anxiety", "fear", "affirmations", "challenges"] as MindsetTab[]).map((tab) => {
            const isActive = activeTab === tab;
            const labels: Record<MindsetTab, string> = {
              anxiety: "Mood Check",
              fear: "Fear Ladder",
              affirmations: "Affirmations",
              challenges: "Challenges",
            };
            return (
              <TouchableOpacity
                key={tab}
                style={[styles.tab, isActive && styles.tabActive]}
                onPress={() => setActiveTab(tab)}
                activeOpacity={0.8}
              >
                <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
                  {labels[tab]}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Tab 1: Daily Anxiety Check-in */}
        {activeTab === "anxiety" && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <MaterialCommunityIcons name="emoticon-outline" size={24} color="#00A8E8" />
              <Text style={styles.cardTitle}>Daily Speech Anxiety Check-In</Text>
            </View>
            <Text style={styles.cardSub}>How anxious or tense do you feel about speaking today?</Text>

            <View style={styles.anxietyScaleRow}>
              {[1, 2, 3, 4, 5].map((val) => {
                const selected = anxietyScore === val;
                const emojis = ["😌", "🙂", "😐", "😟", "😰"];
                const labels = ["Calm", "Mild", "Moderate", "High", "Intense"];
                return (
                  <TouchableOpacity
                    key={val}
                    style={[styles.anxietyTile, selected && styles.anxietyTileSelected]}
                    onPress={() => handleSaveAnxiety(val)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.anxietyEmoji}>{emojis[val - 1]}</Text>
                    <Text style={[styles.anxietyVal, selected && styles.anxietyValSelected]}>
                      {val}
                    </Text>
                    <Text style={styles.anxietyLabel}>{labels[val - 1]}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {anxietyScore !== null && (
              <View style={styles.feedbackBox}>
                <Ionicons name="sparkles" size={18} color="#00A8E8" />
                <Text style={styles.feedbackText}>
                  {anxietyScore <= 2
                    ? "Great confidence today! Try a voluntary speaking challenge to push your gains."
                    : anxietyScore <= 3
                    ? "Moderate tension is normal. Start today's warm-up with 3 minutes of Box Breathing."
                    : "Higher anxiety today. Remember that pausing is powerful and speed does not define clarity."}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Tab 2: Fear Hierarchy Ladder */}
        {activeTab === "fear" && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <MaterialCommunityIcons name="ladder" size={24} color="#8B5CF6" />
              <Text style={styles.cardTitle}>Fear Hierarchy Checklist</Text>
            </View>
            <Text style={styles.cardSub}>
              Track speaking situations from easiest to hardest as you conquer them.
            </Text>

            <View style={styles.ladderList}>
              {FEAR_SITUATIONS.map((item) => {
                const done = completedFearIds.includes(item.id);
                return (
                  <TouchableOpacity
                    key={item.id}
                    style={[styles.ladderItem, done && styles.ladderItemDone]}
                    onPress={() => handleToggleFear(item.id)}
                    activeOpacity={0.8}
                  >
                    <View style={[styles.levelNumBox, done && styles.levelNumBoxDone]}>
                      <Text style={[styles.levelNumText, done && styles.levelNumTextDone]}>
                        {item.level}
                      </Text>
                    </View>
                    <View style={styles.ladderTextWrap}>
                      <Text style={[styles.ladderLabel, done && styles.ladderLabelDone]}>
                        {item.label}
                      </Text>
                      <Text style={styles.ladderDesc}>{item.desc}</Text>
                    </View>
                    <Ionicons
                      name={done ? "checkmark-circle" : "ellipse-outline"}
                      size={24}
                      color={done ? "#10B981" : "#CBD5E1"}
                    />
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* Tab 3: Daily Affirmations */}
        {activeTab === "affirmations" && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <MaterialCommunityIcons name="format-quote-close" size={24} color="#10B981" />
              <Text style={styles.cardTitle}>Daily Mindset Affirmation</Text>
            </View>

            <View style={styles.affirmationBox}>
              <Text style={styles.affirmationQuote}>&quot;{activeAffirmationText}&quot;</Text>

              <TouchableOpacity
                style={styles.speakBtn}
                onPress={handleSpeakAffirmation}
                disabled={isSpeakingAffirmation}
                activeOpacity={0.8}
              >
                <Ionicons name="volume-high" size={20} color="#FFFFFF" />
                <Text style={styles.speakBtnText}>
                  {isSpeakingAffirmation ? "Speaking..." : "Listen To Affirmation"}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.affirmationNavRow}>
              <TouchableOpacity
                style={styles.affNavBtn}
                onPress={() =>
                  setCurrentAffirmationIdx((i) =>
                    (i - 1 + currentAffirmations.length) % currentAffirmations.length
                  )
                }
              >
                <Ionicons name="chevron-back" size={20} color="#00A8E8" />
                <Text style={styles.affNavText}>Previous</Text>
              </TouchableOpacity>

              <Text style={styles.affNavCount}>
                {currentAffirmationIdx + 1} of {currentAffirmations.length}
              </Text>

              <TouchableOpacity
                style={styles.affNavBtn}
                onPress={() =>
                  setCurrentAffirmationIdx((i) => (i + 1) % currentAffirmations.length)
                }
              >
                <Text style={styles.affNavText}>Next</Text>
                <Ionicons name="chevron-forward" size={20} color="#00A8E8" />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Tab 4: Voluntary Speaking Challenges */}
        {activeTab === "challenges" && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <MaterialCommunityIcons name="trophy-outline" size={24} color="#F59E0B" />
              <Text style={styles.cardTitle}>Daily Speaking Challenges</Text>
            </View>
            <Text style={styles.cardSub}>
              Complete voluntary speaking tasks to break social avoidance habits.
            </Text>

            <View style={styles.challengesList}>
              {CHALLENGES.map((ch) => {
                const isDone = completedChallengeIds.includes(ch.id);
                return (
                  <TouchableOpacity
                    key={ch.id}
                    style={[styles.challengeCard, isDone && styles.challengeCardDone]}
                    onPress={() => handleToggleChallenge(ch.id)}
                    activeOpacity={0.8}
                  >
                    <View style={styles.challengeInfo}>
                      <Text style={[styles.challengeTitle, isDone && styles.challengeTitleDone]}>
                        {ch.title}
                      </Text>
                      <Text style={styles.challengeDesc}>{ch.desc}</Text>
                    </View>

                    <Ionicons
                      name={isDone ? "checkmark-circle" : "ellipse-outline"}
                      size={26}
                      color={isDone ? "#10B981" : "#CBD5E1"}
                    />
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },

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

  /* Tab Navigation */
  tabRow: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    padding: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: "center",
    borderRadius: 12,
  },
  tabActive: { backgroundColor: "#00A8E8" },
  tabText: { fontSize: 12, fontWeight: "700", color: "#64748B" },
  tabTextActive: { color: "#FFFFFF" },

  /* Card */
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 20,
    gap: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  cardTitle: { fontSize: 17, fontWeight: "800", color: "#0F172A" },
  cardSub: { fontSize: 13, color: "#64748B", lineHeight: 18 },

  /* Anxiety Tiles */
  anxietyScaleRow: { flexDirection: "row", justifyContent: "space-between", gap: 6 },
  anxietyTile: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 4,
  },
  anxietyTileSelected: {
    backgroundColor: "#F0F9FF",
    borderColor: "#00A8E8",
    borderWidth: 2,
  },
  anxietyEmoji: { fontSize: 24 },
  anxietyVal: { fontSize: 14, fontWeight: "800", color: "#64748B" },
  anxietyValSelected: { color: "#00A8E8" },
  anxietyLabel: { fontSize: 9, fontWeight: "700", color: "#94A3B8" },

  feedbackBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#F0F9FF",
    padding: 14,
    borderRadius: 14,
    marginTop: 4,
  },
  feedbackText: { flex: 1, fontSize: 13, color: "#0369A1", lineHeight: 18, fontWeight: "600" },

  /* Fear Ladder */
  ladderList: { gap: 10 },
  ladderItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    padding: 14,
    borderRadius: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  ladderItemDone: { backgroundColor: "#ECFDF5", borderColor: "#A7F3D0" },
  levelNumBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center",
  },
  levelNumBoxDone: { backgroundColor: "#10B981" },
  levelNumText: { fontSize: 13, fontWeight: "800", color: "#475569" },
  levelNumTextDone: { color: "#FFFFFF" },
  ladderTextWrap: { flex: 1 },
  ladderLabel: { fontSize: 14, fontWeight: "700", color: "#0F172A" },
  ladderLabelDone: { textDecorationLine: "line-through", color: "#059669" },
  ladderDesc: { fontSize: 11, color: "#64748B", marginTop: 2 },

  /* Affirmations */
  affirmationBox: {
    backgroundColor: "#F8FAFC",
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
    gap: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  affirmationQuote: {
    fontSize: 17,
    fontWeight: "700",
    color: "#0F172A",
    textAlign: "center",
    lineHeight: 24,
    fontStyle: "italic",
  },
  speakBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#10B981",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
  },
  speakBtnText: { color: "#FFFFFF", fontWeight: "800", fontSize: 13 },

  affirmationNavRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 6,
  },
  affNavBtn: { flexDirection: "row", alignItems: "center", gap: 4 },
  affNavText: { fontSize: 13, fontWeight: "700", color: "#00A8E8" },
  affNavCount: { fontSize: 12, fontWeight: "700", color: "#64748B" },

  /* Challenges */
  challengesList: { gap: 10 },
  challengeCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    padding: 14,
    borderRadius: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  challengeCardDone: { backgroundColor: "#ECFDF5", borderColor: "#A7F3D0" },
  challengeInfo: { flex: 1, gap: 2 },
  challengeTitle: { fontSize: 14, fontWeight: "800", color: "#0F172A" },
  challengeTitleDone: { textDecorationLine: "line-through", color: "#059669" },
  challengeDesc: { fontSize: 12, color: "#64748B", lineHeight: 17 },
});
