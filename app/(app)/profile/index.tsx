import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ProfileScreen() {
  const router = useRouter();
  const [largeText, setLargeText] = useState(true);
  const [highContrast, setHighContrast] = useState(false);
  const [voiceOutput, setVoiceOutput] = useState(true);
  const [profileImage, setProfileImage] = useState(
    "https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=150",
  );

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permission Denied",
        "We need access to your photos to change your profile picture.",
      );
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    });
    if (!result.canceled) {
      setProfileImage(result.assets[0].uri);
    }
  };

  const navigateToEdit = (field: string, value: string, label: string) => {
    router.push({
      pathname: "/(app)/profile/edit-details" as any,
      params: { field, initialValue: value, label },
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={{ width: 28 }} />
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Avatar Section */}
        <View style={styles.profileSection}>
          <View style={styles.avatarContainer}>
            <Image source={{ uri: profileImage }} style={styles.avatar} />
            <TouchableOpacity style={styles.editAvatarBtn} onPress={pickImage}>
              <MaterialCommunityIcons name="camera" size={14} color="white" />
            </TouchableOpacity>
          </View>
          <Text style={styles.userName}>Sarah Johnson</Text>
          <Text style={styles.patientId}>Patient ID: MV-88291</Text>
        </View>

        {/* Personal Details */}
        <SectionHeader title="Personal Details" icon="account-outline" />
        <View style={styles.detailsCard}>
          <DetailItem
            icon="account-circle-outline"
            label="FULL NAME"
            value="Sarah Johnson"
            onPress={() => navigateToEdit("name", "Sarah Johnson", "Full Name")}
          />
          <DetailItem
            icon="email-outline"
            label="EMAIL ACCOUNT"
            value="s.johnson@email.com"
            onPress={() =>
              navigateToEdit("email", "s.johnson@email.com", "Email")
            }
          />
          <DetailItem
            icon="phone-outline"
            label="PHONE NUMBER"
            value="+1 (555) 012-3456"
            onPress={() =>
              navigateToEdit("phone", "+1 (555) 012-3456", "Phone Number")
            }
          />
          <DetailItem
            icon="home-outline"
            label="HOME ADDRESS"
            value="123 Wellness Way, Apt 4B, Health City"
            isLast
            onPress={() =>
              navigateToEdit(
                "address",
                "123 Wellness Way, Apt 4B, Health City",
                "Home Address",
              )
            }
          />
        </View>

        {/* Emergency Support */}
        <SectionHeader
          title="Emergency Support"
          icon="alert-circle-outline"
          color="#EF4444"
        />
        <View style={styles.emergencyCard}>
          <View style={styles.emergencyHeader}>
            <Text style={styles.emergencyTitle}>Guardian / Caretaker</Text>
            <View style={styles.emergencyBadge}>
              <Text style={styles.emergencyBadgeText}>emergency</Text>
            </View>
          </View>
          <Text style={styles.emergencySubtext}>Primary emergency contact</Text>

          <Text style={styles.emergencyLabel}>FULL NAME</Text>
          <TouchableOpacity
            style={styles.emergencyInputBox}
            onPress={() =>
              navigateToEdit("guardian_name", "Robert Johnson", "Guardian Name")
            }
          >
            <Text style={styles.emergencyValue}>Robert Johnson</Text>
            <MaterialCommunityIcons
              name="pencil-outline"
              size={16}
              color="#CBD5E1"
              style={{ position: "absolute", right: 12, top: 12 }}
            />
          </TouchableOpacity>

          <View style={styles.emergencyRow}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={styles.emergencyLabel}>RELATIONSHIP</Text>
              <TouchableOpacity
                style={styles.emergencyInputBox}
                onPress={() =>
                  navigateToEdit(
                    "guardian_relationship",
                    "Spouse",
                    "Relationship",
                  )
                }
              >
                <Text style={styles.emergencyValue}>Spouse</Text>
                <MaterialCommunityIcons
                  name="pencil-outline"
                  size={16}
                  color="#CBD5E1"
                  style={{ position: "absolute", right: 12, top: 12 }}
                />
              </TouchableOpacity>
            </View>
            <View style={{ flex: 1, marginLeft: 8 }}>
              <Text style={styles.emergencyLabel}>CONTACT NUMBER</Text>
              <TouchableOpacity
                style={styles.emergencyInputBox}
                onPress={() =>
                  navigateToEdit(
                    "guardian_phone",
                    "+1 (555) 987-6543",
                    "Guardian Contact",
                  )
                }
              >
                <Text style={styles.emergencyValue}>+1 (555) 987-6543</Text>
                <MaterialCommunityIcons
                  name="pencil-outline"
                  size={16}
                  color="#CBD5E1"
                  style={{ position: "absolute", right: 12, top: 12 }}
                />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* App Preferences */}
        <SectionHeader
          title="App Preferences"
          icon="cog-outline"
          color="#29B6F6"
        />
        <View style={styles.detailsCard}>
          <PreferenceItem
            icon="format-size"
            title="Large Text Size"
            subtitle="Optimize app for better legibility"
            value={largeText}
            onValueChange={setLargeText}
          />
          <PreferenceItem
            icon="contrast-circle"
            title="High Contrast Mode"
            subtitle="Enhance visual accessibility"
            value={highContrast}
            onValueChange={setHighContrast}
          />
          <PreferenceItem
            icon="volume-high"
            title="Voice Output"
            subtitle="Enable text-to-speech synthesis"
            value={voiceOutput}
            onValueChange={setVoiceOutput}
            isLast
          />
        </View>

        {/* Save Button */}
        <TouchableOpacity style={styles.saveBtn}>
          <MaterialCommunityIcons name="content-save" size={22} color="white" />
          <Text style={styles.saveBtnText}>Save All Changes</Text>
        </TouchableOpacity>

        {/* Security */}
        <SectionHeader title="Security" icon="shield-lock-outline" />
        <View style={styles.detailsCard}>
          <DetailItem
            icon="lock-outline"
            label="PASSWORD"
            value="••••••••••••"
            isLast
            onPress={() => navigateToEdit("password", "", "Password")}
          />
        </View>

        {/* Sign Out */}
        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={() => router.replace("/(auth)/login" as any)}
        >
          <MaterialCommunityIcons name="logout" size={22} color="#EF4444" />
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const SectionHeader = ({ title, icon, color = "#29B6F6" }: any) => (
  <View style={styles.sectionHeader}>
    <MaterialCommunityIcons name={icon} size={20} color={color} />
    <Text style={styles.sectionLabel}>{title}</Text>
  </View>
);

const DetailItem = ({ icon, label, value, isLast, onPress }: any) => (
  <TouchableOpacity
    style={[styles.detailItem, !isLast && styles.borderBottom]}
    onPress={onPress}
  >
    <View style={styles.detailIconBox}>
      <MaterialCommunityIcons name={icon} size={20} color="#29B6F6" />
    </View>
    <View style={{ flex: 1, marginLeft: 12 }}>
      <Text style={styles.detailLabelText}>{label}</Text>
      <Text style={styles.detailValueText}>{value}</Text>
    </View>
    <MaterialCommunityIcons name="pencil-outline" size={16} color="#CBD5E1" />
  </TouchableOpacity>
);

const PreferenceItem = ({
  icon,
  title,
  subtitle,
  value,
  onValueChange,
  isLast,
}: any) => (
  <View style={[styles.preferenceItem, !isLast && styles.borderBottom]}>
    <View style={styles.detailIconBox}>
      <MaterialCommunityIcons name={icon} size={20} color="#64748B" />
    </View>
    <View style={{ flex: 1, marginLeft: 12 }}>
      <Text style={styles.preferenceTitle}>{title}</Text>
      <Text style={styles.preferenceSubtitle}>{subtitle}</Text>
    </View>
    <Switch
      value={value}
      onValueChange={onValueChange}
      trackColor={{ false: "#E2E8F0", true: "#29B6F6" }}
      thumbColor={value ? "#FFFFFF" : "#F1F5F9"}
    />
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    height: 60,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  headerTitle: { fontSize: 18, fontWeight: "700", color: "#1E293B" },
  scrollContent: { padding: 20 },
  profileSection: { alignItems: "center", marginBottom: 25 },
  avatarContainer: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: "white",
    elevation: 5,
    padding: 3,
  },
  avatar: { width: "100%", height: "100%", borderRadius: 45 },
  editAvatarBtn: {
    position: "absolute",
    bottom: 0,
    right: 0,
    backgroundColor: "#29B6F6",
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "white",
  },
  userName: {
    fontSize: 22,
    fontWeight: "800",
    color: "#1E293B",
    marginTop: 15,
  },
  patientId: { fontSize: 14, color: "#64748B" },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 15,
    marginTop: 25,
  },
  sectionLabel: { fontSize: 16, fontWeight: "700", color: "#1E293B" },
  detailsCard: {
    backgroundColor: "white",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    overflow: "hidden",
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
  emergencyCard: {
    backgroundColor: "white",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#FEE2E2",
    padding: 18,
  },
  emergencyHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  emergencyTitle: { fontSize: 16, fontWeight: "700", color: "#1E293B" },
  emergencyBadge: {
    backgroundColor: "#FEE2E2",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  emergencyBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#EF4444",
    textTransform: "uppercase",
  },
  emergencySubtext: { fontSize: 12, color: "#94A3B8", marginBottom: 15 },
  emergencyLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: "#94A3B8",
    marginTop: 12,
    marginBottom: 6,
  },
  emergencyInputBox: {
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    position: "relative",
  },
  emergencyValue: { fontSize: 14, fontWeight: "600", color: "#1E293B" },
  emergencyRow: { flexDirection: "row", marginTop: 0 },
  preferenceItem: { flexDirection: "row", alignItems: "center", padding: 15 },
  preferenceTitle: { fontSize: 15, fontWeight: "600", color: "#1E293B" },
  preferenceSubtitle: { fontSize: 12, color: "#94A3B8", marginTop: 2 },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#29B6F6",
    borderRadius: 16,
    paddingVertical: 16,
    marginTop: 25,
    marginBottom: 10,
    gap: 10,
    elevation: 3,
  },
  saveBtnText: { color: "white", fontSize: 18, fontWeight: "700" },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 30,
    marginBottom: 30,
    gap: 10,
  },
  logoutText: { color: "#EF4444", fontSize: 16, fontWeight: "700" },
});
