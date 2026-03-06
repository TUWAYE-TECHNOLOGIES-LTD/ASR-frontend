import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useRef } from "react";
import {
  Animated,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";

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
        <TouchableOpacity style={styles.notificationButton}>
          <Ionicons name="notifications-outline" size={24} color="#5A7A8A" />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Speech Without{"\n"}Barriers</Text>

        {/* Tip Card */}
        <View style={styles.tipCard}>
          <View style={styles.tipIconWrap}>
            <Text style={{ fontSize: 22 }}>🙂</Text>
          </View>
          <Text style={styles.tipText}>
            Tip: Practice just 5 minutes today for big results!
          </Text>
        </View>

        {/* Let's Talk Card */}
        <AnimatedCard
          style={[styles.card, styles.greenCard]}
          onPress={() => router.push("/(app)/communication" as any)}
        >
          <View style={styles.cardInner}>
            <View
              style={[
                styles.cardIcon,
                { backgroundColor: "rgba(255,255,255,0.25)" },
              ]}
            >
              <Ionicons name="mic" size={28} color="#fff" />
            </View>
            <Text style={styles.cardTitleWhite}>Let's Talk</Text>
            <Ionicons
              name="chevron-forward"
              size={22}
              color="rgba(255,255,255,0.85)"
              style={{ marginLeft: "auto" }}
            />
          </View>
        </AnimatedCard>

        {/* Calm Breathing Mini Card */}
        <View style={styles.miniCardRow}>
          <View style={styles.miniCard}>
            <View style={[styles.miniIcon, { backgroundColor: "#EAF4FB" }]}>
              <Ionicons name="water-outline" size={20} color="#4A90D9" />
            </View>
            <Text style={styles.miniCardText}>
              Calm Breathing{"\n"}Exercise
            </Text>
          </View>
        </View>

        {/* Therapy Services Card */}
        <AnimatedCard
          style={[styles.card, styles.blueCard]}
          onPress={() => router.push("/(app)/therapy" as any)}
        >
          <View style={styles.cardInner}>
            <View
              style={[
                styles.cardIcon,
                { backgroundColor: "rgba(255,255,255,0.25)" },
              ]}
            >
              <Ionicons name="medkit-outline" size={28} color="#fff" />
            </View>
            <View style={styles.cardTextBlock}>
              <Text style={styles.cardTitleWhite}>Therapy Services</Text>
              <Text style={styles.cardSubWhite}>
                Personalized speech practice
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={22}
              color="rgba(255,255,255,0.85)"
              style={{ marginLeft: "auto" }}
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
        <Ionicons name="call" size={26} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#D6EAF8" },
  blob1: {
    position: "absolute",
    top: -40,
    right: -50,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: "rgba(179, 229, 252, 0.35)",
  },
  blob2: {
    position: "absolute",
    bottom: "30%",
    left: -60,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: "rgba(200, 230, 201, 0.35)",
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
    backgroundColor: "rgba(255,255,255,0.85)",
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  notificationButton: {
    width: 44,
    height: 44,
    backgroundColor: "rgba(255,255,255,0.85)",
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  scrollContent: { paddingHorizontal: 22, paddingTop: 24 },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: "#1E293B",
    textAlign: "center",
    marginBottom: 28,
    lineHeight: 36,
    letterSpacing: 0.2,
  },
  tipCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.88)",
    borderRadius: 22,
    padding: 16,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  tipIconWrap: {
    width: 48,
    height: 48,
    backgroundColor: "#FFF3E0",
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  tipText: {
    flex: 1,
    fontSize: 14.5,
    color: "#455A64",
    fontWeight: "500",
    lineHeight: 21,
  },
  card: {
    borderRadius: 24,
    marginBottom: 14,
    shadowOpacity: 0.2,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  greenCard: { backgroundColor: "#3DC85C", shadowColor: "#3DC85C" },
  blueCard: { backgroundColor: "#3AACF0", shadowColor: "#3AACF0" },
  cardInner: { flexDirection: "row", alignItems: "center", padding: 20 },
  cardIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  cardTitleWhite: {
    fontSize: 22,
    fontWeight: "800",
    color: "#fff",
    letterSpacing: 0.2,
  },
  cardTextBlock: { flex: 1 },
  cardSubWhite: {
    fontSize: 13.5,
    color: "rgba(255,255,255,0.85)",
    fontWeight: "500",
    marginTop: 2,
  },
  miniCardRow: { alignItems: "flex-end", marginBottom: 14, marginTop: -4 },
  miniCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.88)",
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
    width: "60%",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  miniIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  miniCardText: {
    fontSize: 13,
    color: "#37474F",
    fontWeight: "600",
    lineHeight: 18,
  },
  floatingButton: {
    position: "absolute",
    bottom: 90,
    right: 22,
    width: 64,
    height: 64,
    backgroundColor: "#E8536A",
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#E8536A",
    shadowOpacity: 0.45,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 14,
  },
});
