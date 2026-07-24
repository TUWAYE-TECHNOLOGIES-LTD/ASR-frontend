import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";
import { useLang } from "../../contexts/LanguageContext";
import { getSupabase } from "../../lib/supabase";

const FALLBACK_TIPS = [
  "Practice just 5 minutes today for big results!",
  "Consistency is key to improving your speech.",
  "Take deep breaths before each practice session.",
  "Don't rush - focus on clear pronunciation.",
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
  const router = useRouter();
  const { t, lang } = useLang();
  const [tips, setTips] = useState<string[]>(FALLBACK_TIPS);
  const [currentTipIndex, setCurrentTipIndex] = useState(0);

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

        if (error) {
          console.warn("Could not fetch app_tips from Supabase:", error.message);
          return;
        }

        if (data && data.length > 0) {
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

  useEffect(() => {
    if (tips.length === 0) return;
    const interval = setInterval(() => {
      setCurrentTipIndex((prev) => (prev + 1) % tips.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [tips.length]);

  return (
    <View style={styles.container}>
      {/* Soft blob accents */}
      <View style={styles.blob1} />
      <View style={styles.blob2} />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.logoContainer}>
          <Ionicons name="chatbubble-outline" size={20} color="#4A90D9" />
        </View>
        <Pressable
          style={({ pressed }) => [
            styles.notificationButton,
            { opacity: pressed ? 0.6 : 1 },
          ]}
        >
          <Ionicons name="notifications-outline" size={24} color="#5A7A8A" />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>{t("home_title")}</Text>

        {/* Tip Card - Rotating Tips */}
        <View style={styles.tipCard}>
          <View style={styles.tipIconWrap}>
            <Text style={{ fontSize: 24 }}>💡</Text>
          </View>
          <View style={styles.tipContent}>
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

        <View style={styles.divider} />

        {/* Let's Talk Card */}
        <AnimatedCard
          style={[styles.card, styles.greenCard]}
          onPress={() => router.push("/(app)/communication" as any)}
        >
          <View style={styles.cardInner}>
            <View
              style={[
                styles.cardIcon,
                { backgroundColor: "rgba(255,255,255,0.3)" },
              ]}
            >
              <Ionicons name="mic" size={32} color="#fff" />
            </View>
            <View style={styles.cardContent}>
              <Text style={styles.cardTitleWhite}>{t("home_lets_talk")}</Text>
              <Text style={styles.cardDescWhite}>
                Practice speaking & communicate
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={24}
              color="rgba(255,255,255,0.9)"
            />
          </View>
        </AnimatedCard>

        {/* Therapy Services Card */}
        <AnimatedCard
          style={[styles.card, styles.blueCard]}
          onPress={() => router.push("/(app)/therapy" as any)}
        >
          <View style={styles.cardInner}>
            <View
              style={[
                styles.cardIcon,
                { backgroundColor: "rgba(255,255,255,0.3)" },
              ]}
            >
              <Ionicons name="medkit-outline" size={32} color="#fff" />
            </View>
            <View style={styles.cardContent}>
              <Text style={styles.cardTitleWhite}>{t("home_therapy")}</Text>
              <Text style={styles.cardDescWhite}>{t("home_therapy_sub")}</Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={24}
              color="rgba(255,255,255,0.9)"
            />
          </View>
        </AnimatedCard>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Floating Emergency Button */}
      <TouchableOpacity
        style={styles.floatingButton}
        onPress={() => router.push("/(app)/therapy/guardian" as any)}
        activeOpacity={0.85}
      >
        <Ionicons name="call" size={30} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  blob1: {
    position: "absolute",
    top: -100,
    right: -200,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: "rgba(14, 165, 233, 0.08)",
    pointerEvents: "none",
  },
  blob2: {
    position: "absolute",
    bottom: "30%",
    left: -60,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: "rgba(61, 200, 92, 0.08)",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingTop: Platform.OS === "ios" ? 58 : 40,
    alignItems: "center",
  },
  logoContainer: {
    width: 44,
    height: 44,
    backgroundColor: "white",
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
      },
      android: { elevation: 2 },
    }),
  },
  notificationButton: {
    width: 44,
    height: 44,
    backgroundColor: "transparent",
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 24,
    lineHeight: 40,
    letterSpacing: -0.5,
    textAlign: "center",
  },
  tipCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FEF3C7",
    borderRadius: 16,
    padding: 16,
    marginBottom: 28,
    borderLeftWidth: 4,
    borderLeftColor: "#F97316",
  },
  tipIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  tipContent: {
    flex: 1,
  },
  tipLabel: {
    fontSize: 14,
    color: "#92400E",
    fontWeight: "600",
    lineHeight: 20,
  },
  tipIndicator: {
    flexDirection: "row",
    gap: 4,
    marginTop: 8,
  },
  tipDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(146, 64, 14, 0.3)",
  },
  tipDotActive: {
    backgroundColor: "#F97316",
    width: 6,
  },
  divider: {
    height: 1,
    backgroundColor: "#E2E8F0",
    marginBottom: 20,
  },
  card: {
    borderRadius: 20,
    marginBottom: 16,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
      },
      android: { elevation: 4 },
    }),
  },
  greenCard: {
    backgroundColor: "#3DC896",
  },
  blueCard: {
    backgroundColor: "#00A8E8",
  },
  cardInner: {
    flexDirection: "row",
    alignItems: "center",
    padding: 20,
    gap: 16,
  },
  cardIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    flexShrink: 0,
  },
  cardContent: {
    flex: 1,
  },
  cardTitleWhite: {
    fontSize: 20,
    fontWeight: "700",
    color: "#fff",
    letterSpacing: 0.3,
  },
  cardDescWhite: {
    fontSize: 13,
    color: "rgba(255,255,255,0.9)",
    fontWeight: "500",
    marginTop: 4,
    lineHeight: 18,
  },
  floatingButton: {
    position: "absolute",
    bottom: 30,
    right: 30,
    width: 65,
    height: 65,
    borderRadius: 32.5,
    backgroundColor: "#EF4444",
    justifyContent: "center",
    alignItems: "center",
    elevation: 8,
    ...Platform.select({
      ios: {
        shadowColor: "#EF4444",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 8,
      },
    }),
  },
});
