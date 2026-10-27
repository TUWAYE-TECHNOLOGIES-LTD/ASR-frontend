import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Clipboard,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getTherapistDashboardData, TherapistDashboardData } from "../../utils/therapist";
import { getProfile, UserProfile } from "../../utils/profile";
import * as Linking from "expo-linking";

export default function EarningsScreen() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [data, setData] = useState<TherapistDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getTherapistDashboardData(),
      getProfile()
    ]).then(([dashboardRes, profileRes]) => {
      setData(dashboardRes);
      setProfile(profileRes);
      setLoading(false);
    });
  }, []);

  const handleCopyLink = () => {
    if (profile?.therapistCode) {
      Clipboard.setString(profile.therapistCode);
      alert("Code copied to clipboard: " + profile.therapistCode);
    } else {
      alert("No therapist code found for this profile.");
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Earnings & Referrals</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {loading ? (
          <ActivityIndicator size="large" color="#29B6F6" style={{ marginTop: 40 }} />
        ) : (
          <>
            {/* Earnings Card */}
            <View style={styles.earningsCard}>
              <View style={styles.earningsIconBg}>
                <MaterialCommunityIcons name="wallet-outline" size={28} color="white" />
              </View>
              <View style={styles.earningsContent}>
                <Text style={styles.earningsLabel}>Total Earnings</Text>
                <Text style={styles.earningsValue}>UGX {data?.earnings.toLocaleString()}</Text>
              </View>
            </View>

            {/* Referral Section */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Your Referral Code</Text>
            </View>

            <View style={styles.codeCard}>
              <View style={styles.codeWrapper}>
                <Text style={styles.codeText} numberOfLines={1} adjustsFontSizeToFit>{profile?.therapistCode || "NO CODE"}</Text>
              </View>
              <Text style={styles.codeInstructions}>
                Share this code with your patients. When they sign up using this code, they will be automatically linked to your account.
              </Text>

              <TouchableOpacity style={styles.copyBtn} onPress={handleCopyLink}>
                <MaterialCommunityIcons name="content-copy" size={20} color="white" />
                <Text style={styles.copyBtnText}>Copy Code</Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F0F9FF" },
  header: {
    paddingHorizontal: 24,
    paddingVertical: 20,
  },
  headerTitle: { fontSize: 24, fontWeight: "800", color: "#1E293B" },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 40, width: '100%', maxWidth: 800, alignSelf: 'center' },
  earningsCard: {
    backgroundColor: "#29B6F6",
    borderRadius: 24,
    padding: 24,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#29B6F6",
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
    marginBottom: 30,
  },
  earningsIconBg: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 20,
  },
  earningsContent: { flex: 1 },
  earningsLabel: { color: "rgba(255,255,255,0.9)", fontSize: 14, fontWeight: "600", marginBottom: 6 },
  earningsValue: { color: "white", fontSize: 28, fontWeight: "800" },
  
  sectionHeader: { marginBottom: 16, paddingHorizontal: 4 },
  sectionTitle: { fontSize: 18, fontWeight: "700", color: "#334155" },
  
  codeCard: {
    backgroundColor: "white",
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
  },
  codeWrapper: {
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 30,
    paddingVertical: 16,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "#E2E8F0",
    borderStyle: "dashed",
    marginBottom: 20,
  },
  codeText: {
    fontSize: 20,
    fontWeight: "900",
    color: "#29B6F6",
    letterSpacing: 1,
    textAlign: "center",
  },
  codeInstructions: {
    textAlign: "center",
    color: "#64748B",
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 24,
    paddingHorizontal: 10,
  },
  copyBtn: {
    backgroundColor: "#1E293B",
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    gap: 8,
    width: "100%",
    justifyContent: "center",
  },
  copyBtnText: {
    color: "white",
    fontSize: 16,
    fontWeight: "700",
  }
});
