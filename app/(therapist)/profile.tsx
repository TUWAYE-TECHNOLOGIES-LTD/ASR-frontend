import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../../hooks/useAuth";
import { getProfile, UserProfile } from "../../utils/profile";
import { openFeedbackForm } from "../../services/feedback_config.service";

export default function TherapistProfileScreen() {
  const router = useRouter();
  const { user, logout, isLoading, error } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);

  useFocusEffect(
    useCallback(() => {
      getProfile().then(setProfile);
    }, [])
  );

  const navigateToEdit = (field: string, label: string) => {
    router.push({
      pathname: "/(therapist)/edit-details" as any,
      params: { field, initialValue: (profile as any)?.[field] ?? "", label },
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Profile</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{profile?.name?.charAt(0).toUpperCase() || "?"}</Text>
          </View>
          <Text style={styles.name}>Dr. {profile?.name || "Therapist"}</Text>
          <Text style={styles.email}>{profile?.email || "No email"}</Text>
        </View>

        <View style={styles.detailsCard}>
          <DetailItem
            icon="identifier"
            label="THERAPIST CODE"
            value={profile?.therapistCode || "Pending"}
          />
          <DetailItem
            icon="wallet-outline"
            label="MOBILE MONEY NAME"
            value={profile?.momoName || "Tap to set"}
            onPress={() => navigateToEdit("momoName", "MoMo Name")}
          />
          <DetailItem
            icon="email-outline"
            label="EMAIL ACCOUNT"
            value={profile?.email || "Tap to set"}
            onPress={() => navigateToEdit("email", "Email")}
          />
          <DetailItem
            icon="phone-outline"
            label="PHONE NUMBER"
            value={profile?.phone || "Tap to set"}
            onPress={() => navigateToEdit("phone", "Phone Number")}
          />
          <DetailItem
            icon="lock-outline"
            label="PASSWORD"
            value="••••••••••••"
            isLast
            onPress={() => navigateToEdit("password", "Password")}
          />
        </View>

        {/* Feedback Section for Therapist */}
        <View style={styles.feedbackCard}>
          <TouchableOpacity
            style={styles.feedbackItem}
            onPress={() => openFeedbackForm()}
            activeOpacity={0.7}
          >
            <View style={[styles.detailIconBox, { backgroundColor: "#E0F2FE" }]}>
              <MaterialCommunityIcons name="comment-quote-outline" size={22} color="#0284C7" />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ fontSize: 15, fontWeight: "700", color: "#1E293B" }}>
                Give Feedback / Share Your Views
              </Text>
              <Text style={{ fontSize: 12, color: "#64748B", marginTop: 2 }}>
                Share clinical observations, views, or suggestions for Tuwaye AI
              </Text>
            </View>
            <MaterialCommunityIcons name="open-in-new" size={18} color="#0284C7" />
          </TouchableOpacity>
        </View>

        {error && <Text accessibilityRole="alert">{error}</Text>}
        <TouchableOpacity style={styles.logoutBtn} onPress={logout} disabled={isLoading}>
          <MaterialCommunityIcons name="logout" size={24} color="#EF4444" />
          <Text style={styles.logoutText}>{isLoading ? 'Signing out…' : 'Log Out'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const DetailItem = ({ icon, label, value, isLast, onPress }: any) => (
  <TouchableOpacity
    style={[styles.detailItem, !isLast && styles.borderBottom]}
    onPress={onPress}
    disabled={!onPress}
  >
    <View style={styles.detailIconBox}>
      <MaterialCommunityIcons name={icon} size={20} color="#29B6F6" />
    </View>
    <View style={{ flex: 1, marginLeft: 12 }}>
      <Text style={styles.detailLabelText}>{label}</Text>
      <Text style={styles.detailValueText}>{value}</Text>
    </View>
    {onPress && <MaterialCommunityIcons name="pencil-outline" size={16} color="#CBD5E1" />}
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F0F9FF" },
  header: {
    paddingHorizontal: 24,
    paddingVertical: 20,
  },
  headerTitle: { fontSize: 24, fontWeight: "800", color: "#1E293B" },
  content: { paddingHorizontal: 20, paddingBottom: 40, width: '100%', maxWidth: 800, alignSelf: 'center' },
  
  profileCard: {
    backgroundColor: "white",
    borderRadius: 20,
    padding: 30,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
    marginBottom: 20,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#29B6F6",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  avatarText: { color: "white", fontSize: 32, fontWeight: "800" },
  name: { fontSize: 22, fontWeight: "800", color: "#1E293B", marginBottom: 4 },
  email: { fontSize: 14, color: "#64748B" },
  
  detailsCard: {
    backgroundColor: "white",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    overflow: "hidden",
    marginBottom: 30,
  },
  detailItem: { flexDirection: "row", alignItems: "center", padding: 15 },
  borderBottom: { borderBottomWidth: 1, borderBottomColor: "#F1F5F9" },
  detailIconBox: {
    width: 38,
    height: 38,
    backgroundColor: "#F0F9FF",
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  detailLabelText: { fontSize: 10, fontWeight: "800", color: "#94A3B8" },
  detailValueText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1E293B",
    marginTop: 2,
  },

  feedbackCard: {
    backgroundColor: "white",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    overflow: "hidden",
    marginBottom: 30,
  },
  feedbackItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 15,
  },

  logoutBtn: {
    backgroundColor: "white",
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 16,
    gap: 12,
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#FEE2E2",
  },
  logoutText: {
    color: "#EF4444",
    fontSize: 16,
    fontWeight: "700",
  }
});
