import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import PaymentModal from "../../components/payment/PaymentModal";

export default function SubscriptionScreen() {
  const router = useRouter();
  const [paymentVisible, setPaymentVisible] = useState(false);

  const trialFeatures = [
    "Full access to Let's Talk",
    "All practice modules",
    "Therapy dashboard",
    "English & Luganda support",
    "Progress tracking",
  ];

  const freeIncluded = [
    "Let's Talk (5 sessions/day)",
    "Basic practice modules",
    "English language support",
  ];

  const freeExcluded = [
    "Luganda language support",
    "Therapy dashboard",
    "Progress tracking",
    "Unlimited chat sessions",
  ];

  const premiumFeatures = [
    "Unlimited Let's Talk",
    "All practice modules",
    "Full therapy dashboard",
    "English & Luganda support",
    "Detailed progress tracking",
    "Weak sound analysis",
    "Guardian & therapist access",
    "Priority support",
  ];

  return (
    <>
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} activeOpacity={0.7}>
          <Ionicons name="chevron-back" size={26} color="#0F172A" />
        </TouchableOpacity>
        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>Choose Your Plan</Text>
          <Text style={styles.headerSub}>Start free. Upgrade when you&apos;re ready.</Text>
        </View>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* ── TRIAL CARD ── */}
        <View style={styles.trialCard}>
          {/* Badge */}
          <View style={styles.trialBadge}>
            <Text style={styles.trialBadgeText}>14 DAYS FREE</Text>
          </View>

          {/* Icon */}
          <View style={styles.trialIconWrap}>
            <MaterialCommunityIcons name="timer-sand" size={44} color="#0EA5E9" />
          </View>

          <Text style={styles.planName}>Trial</Text>
          <Text style={styles.trialPrice}>Free for 14 days</Text>
          <Text style={styles.noCreditCard}>NO CREDIT CARD REQUIRED</Text>

          {/* Features */}
          <View style={styles.featuresCard}>
            {trialFeatures.map((f, i) => (
              <View key={i} style={styles.featureRow}>
                <Ionicons name="checkmark-circle" size={22} color="#3DC896" />
                <Text style={styles.featureText}>{f}</Text>
              </View>
            ))}
          </View>

          <TouchableOpacity style={styles.trialBtn} activeOpacity={0.85} onPress={() => router.replace('/(app)/home')}>
            <Text style={styles.trialBtnText}>Continue to App</Text>
          </TouchableOpacity>

          <Text style={styles.testimonial}>
            &quot;Tuwaye AI helped me find my voice when I felt silent.{"\n"}Highly recommended.&quot;
          </Text>
        </View>

        {/* ── FREE CARD ── */}
        <View style={styles.freeCard}>
          {/* Badge */}
          <View style={styles.freeBadge}>
            <Text style={styles.freeBadgeText}>BASIC</Text>
          </View>

          {/* Icon */}
          <View style={styles.freeIconWrap}>
            <Ionicons name="person-outline" size={36} color="#94A3B8" />
          </View>

          <Text style={styles.planName}>Free</Text>
          <View style={styles.priceRow}>
            <Text style={styles.freePrice}>$0</Text>
            <Text style={styles.priceMonth}> / month</Text>
          </View>
          <Text style={styles.limitedText}>Limited features</Text>

          {/* Features */}
          <View style={styles.featuresCard}>
            {freeIncluded.map((f, i) => (
              <View key={i} style={styles.featureRow}>
                <Ionicons name="checkmark-circle" size={22} color="#3DC896" />
                <Text style={styles.featureText}>{f}</Text>
              </View>
            ))}
            {freeExcluded.map((f, i) => (
              <View key={i} style={styles.featureRow}>
                <Ionicons name="close-circle" size={22} color="#FDA4AF" />
                <Text style={[styles.featureText, styles.featureTextDisabled]}>{f}</Text>
              </View>
            ))}
          </View>

          <TouchableOpacity style={styles.freeBtn} activeOpacity={0.85} onPress={() => router.replace('/(app)/home')}>
            <Text style={styles.freeBtnText}>Continue Free</Text>
          </TouchableOpacity>
        </View>

        {/* ── PREMIUM CARD ── */}
        <View style={styles.premiumCard}>
          {/* Badge */}
          <View style={styles.popularBadge}>
            <Text style={styles.popularBadgeText}>MOST POPULAR</Text>
          </View>

          {/* Crown icon */}
          <View style={styles.crownWrap}>
            <MaterialCommunityIcons name="crown" size={30} color="#F59E0B" />
          </View>

          <Text style={styles.premiumName}>Premium</Text>
          <View style={styles.priceRow}>
            <Text style={styles.premiumPrice}>See current price</Text>
          </View>
          <Text style={styles.premiumSubtext}>Billed monthly. Cancel anytime.</Text>

          <View style={styles.premiumDivider} />

          {/* Features */}
          {premiumFeatures.map((f, i) => (
            <View key={i} style={styles.premiumFeatureRow}>
              <Ionicons name="checkmark" size={18} color="#F59E0B" />
              <Text style={styles.premiumFeatureText}>{f}</Text>
            </View>
          ))}

          <TouchableOpacity style={styles.premiumBtn} activeOpacity={0.85} onPress={() => setPaymentVisible(true)}>
            <Text style={styles.premiumBtnText}>Get Premium</Text>
          </TouchableOpacity>
        </View>

        {/* Footer */}
        <Text style={styles.footerNote}>Your current plan and payment amount are confirmed before checkout.</Text>
      </ScrollView>
    </SafeAreaView>
    <PaymentModal visible={paymentVisible} onClose={() => setPaymentVisible(false)} onSuccess={() => setPaymentVisible(false)} />
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 12,
  },
  headerText: { flex: 1, alignItems: "center" },
  headerTitle: { fontSize: 22, fontWeight: "900", color: "#0F172A" },
  headerSub: { fontSize: 13, color: "#64748B", marginTop: 2 },

  scroll: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    gap: 16,
    width: '100%',
    maxWidth: 800,
    alignSelf: 'center',
  },

  // Shared
  planName: {
    fontSize: 24,
    fontWeight: "900",
    color: "#0F172A",
    textAlign: "center",
    marginBottom: 4,
  },
  featuresCard: {
    width: "100%",
    backgroundColor: "#F8FAFC",
    borderRadius: 14,
    padding: 14,
    marginVertical: 16,
    gap: 10,
  },
  featureRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  featureText: { fontSize: 15, color: "#0F172A", fontWeight: "500", flex: 1 },
  featureTextDisabled: { color: "#94A3B8" },
  priceRow: { flexDirection: "row", alignItems: "baseline" },
  footerNote: {
    fontSize: 12,
    color: "#94A3B8",
    textAlign: "center",
    marginTop: 8,
  },
  restoreText: {
    fontSize: 13,
    color: "#0EA5E9",
    fontWeight: "600",
    textAlign: "center",
    marginTop: 6,
  },

  // ── Trial ──
  trialCard: {
    backgroundColor: "white",
    borderRadius: 24,
    padding: 20,
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "#E0F2FE",
    ...Platform.select({
      ios: { shadowColor: "#0EA5E9", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12 },
      android: { elevation: 3 },
    }),
  },
  trialBadge: {
    alignSelf: "flex-end",
    backgroundColor: "#0EA5E9",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 12,
  },
  trialBadgeText: { color: "white", fontSize: 12, fontWeight: "800", letterSpacing: 0.5 },
  trialIconWrap: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: "#E0F2FE",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
  },
  trialPrice: { fontSize: 20, fontWeight: "800", color: "#0EA5E9", textAlign: "center" },
  noCreditCard: { fontSize: 11, color: "#94A3B8", fontWeight: "700", letterSpacing: 1, marginTop: 4 },
  trialBtn: {
    width: "100%",
    backgroundColor: "#0EA5E9",
    height: 54,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    elevation: 4,
  },
  trialBtnText: { color: "white", fontSize: 16, fontWeight: "800" },
  testimonial: {
    fontSize: 13,
    color: "#64748B",
    textAlign: "center",
    fontStyle: "italic",
    lineHeight: 20,
    marginTop: 16,
    paddingHorizontal: 8,
  },

  // ── Free ──
  freeCard: {
    backgroundColor: "white",
    borderRadius: 24,
    padding: 20,
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
    ...Platform.select({
      ios: { shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8 },
      android: { elevation: 2 },
    }),
  },
  freeBadge: {
    alignSelf: "flex-end",
    backgroundColor: "#E2E8F0",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 12,
  },
  freeBadgeText: { color: "#64748B", fontSize: 12, fontWeight: "800", letterSpacing: 0.5 },
  freeIconWrap: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: "#F1F5F9",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
  },
  freePrice: { fontSize: 32, fontWeight: "900", color: "#0F172A" },
  priceMonth: { fontSize: 15, color: "#64748B", fontWeight: "500" },
  limitedText: { fontSize: 13, color: "#94A3B8", marginTop: 2 },
  freeBtn: {
    width: "100%",
    backgroundColor: "#F1F5F9",
    height: 54,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  freeBtnText: { color: "#64748B", fontSize: 16, fontWeight: "800" },

  // ── Premium ──
  premiumCard: {
    borderRadius: 24,
    padding: 24,
    backgroundColor: "#0F2D5A",
    ...Platform.select({
      ios: { shadowColor: "#0EA5E9", shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.25, shadowRadius: 16 },
      android: { elevation: 8 },
    }),
  },
  popularBadge: {
    alignSelf: "flex-end",
    backgroundColor: "#F59E0B",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    marginBottom: 12,
  },
  popularBadgeText: { color: "white", fontSize: 11, fontWeight: "800", letterSpacing: 0.5 },
  crownWrap: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: "rgba(245,158,11,0.15)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  premiumName: { fontSize: 26, fontWeight: "900", color: "white", marginBottom: 6 },
  premiumPrice: { fontSize: 26, fontWeight: "900", color: "white" },
  premiumMonth: { fontSize: 14, color: "rgba(255,255,255,0.7)", fontWeight: "500" },
  premiumSubtext: { fontSize: 13, color: "rgba(255,255,255,0.6)", marginTop: 4, marginBottom: 16 },
  premiumDivider: { height: 1, backgroundColor: "rgba(255,255,255,0.15)", marginBottom: 16 },
  premiumFeatureRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 10 },
  premiumFeatureText: { fontSize: 15, color: "white", fontWeight: "500", flex: 1 },
  premiumBtn: {
    backgroundColor: "#F59E0B",
    height: 54,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 8,
  },
  premiumBtnText: { color: "#0F172A", fontSize: 16, fontWeight: "900" },
});
