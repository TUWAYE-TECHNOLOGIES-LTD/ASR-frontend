import { MaterialCommunityIcons, Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const COMMUNITY_MILESTONES = [
  { id: "m1", name: "Sarah K. (Kampala)", text: "Completed 7 days of daily breathing exercises!", time: "2 hours ago", icon: "fire", color: "#F97316" },
  { id: "m2", name: "David O. (Entebbe)", text: "Achieved 92% pronunciation accuracy on sentence practice!", time: "4 hours ago", icon: "trophy", color: "#F59E0B" },
  { id: "m3", name: "Grace N. (Jinja)", text: "Spoke a phrase in Kiswahili AAC board for the first time!", time: "Yesterday", icon: "sparkles", color: "#8B5CF6" },
];

const MOTIVATION_TIPS = [
  { title: "Pausing is Power", tip: "Taking a 2-second breath before answering reduces muscle tension by up to 40%." },
  { title: "Consistency over Speed", tip: "10 minutes of daily sound practice creates stronger neural pathways than 1 long session per week." },
  { title: "Celebrate Every Attempt", tip: "Clarity improves through repetition. Every practice session counts!" },
];

export default function CommunityScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.push("/(app)/home" as any)}
          accessibilityLabel="Go back home"
          accessibilityRole="button"
        >
          <Ionicons name="chevron-back" size={26} color="#1E293B" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Motivation & Community</Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Banner */}
        <View style={styles.banner}>
          <MaterialCommunityIcons name="account-group" size={32} color="#FFFFFF" />
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerTitle}>Tuwaye Practice Community</Text>
            <Text style={styles.bannerSub}>
              You are practicing alongside speech therapy users across Uganda & East Africa.
            </Text>
          </View>
        </View>

        {/* Milestones Section */}
        <Text style={styles.sectionTitle}>Recent Peer Milestones</Text>
        <View style={styles.list}>
          {COMMUNITY_MILESTONES.map((item) => (
            <View key={item.id} style={styles.card}>
              <View style={[styles.iconBox, { backgroundColor: item.color + "1A" }]}>
                <MaterialCommunityIcons name={item.icon as any} size={22} color={item.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.userName}>{item.name}</Text>
                <Text style={styles.userText}>{item.text}</Text>
                <Text style={styles.timeText}>{item.time}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Daily Motivation Tips */}
        <Text style={styles.sectionTitle}>Therapist Insights & Tips</Text>
        <View style={styles.list}>
          {MOTIVATION_TIPS.map((tip, idx) => (
            <View key={idx} style={styles.tipCard}>
              <View style={styles.tipBadge}>
                <MaterialCommunityIcons name="lightbulb-outline" size={18} color="#00A8E8" />
                <Text style={styles.tipTitle}>{tip.title}</Text>
              </View>
              <Text style={styles.tipText}>{tip.tip}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  headerTitle: { fontSize: 18, fontWeight: "700", color: "#1E293B" },
  content: { padding: 20, width: '100%', maxWidth: 900, alignSelf: 'center' },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#00A8E8",
    borderRadius: 20,
    padding: 18,
    gap: 14,
    marginBottom: 20,
  },
  bannerTitle: { fontSize: 16, fontWeight: "800", color: "#FFFFFF" },
  bannerSub: { fontSize: 12, color: "#E0F4FD", marginTop: 2, lineHeight: 16 },
  sectionTitle: { fontSize: 17, fontWeight: "800", color: "#1E293B", marginBottom: 12, marginTop: 4 },
  list: { gap: 12, marginBottom: 20 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 12,
  },
  iconBox: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center" },
  userName: { fontSize: 14, fontWeight: "700", color: "#1E293B" },
  userText: { fontSize: 13, color: "#475569", marginTop: 2 },
  timeText: { fontSize: 11, color: "#94A3B8", marginTop: 4 },
  tipCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  tipBadge: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 6 },
  tipTitle: { fontSize: 14, fontWeight: "700", color: "#00A8E8" },
  tipText: { fontSize: 13, color: "#475569", lineHeight: 18 },
});

