import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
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
import PaymentModal from "../../components/payment/PaymentModal";
import { useLang } from "../../contexts/LanguageContext";
import { usePayment } from "../../hooks/usePayment";
import { PLAN_PRICES } from "../../services/payment.service";
import { getProfile, saveProfile, UserProfile } from "../../utils/profile";

export default function SettingsScreen() {
  const router = useRouter();
  const { t } = useLang();
  const [largeText, setLargeText] = useState(true);
  const [highContrast, setHighContrast] = useState(false);
  const [voiceOutput, setVoiceOutput] = useState(true);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const { isPremium, premiumDetails, planType, isHydrated, isSyncing, revoke } = usePayment();

  useEffect(() => {
    getProfile().then(setProfile);
  }, []);

  const update = async (field: keyof UserProfile, value: string) => {
    if (!profile) return;
    const updated = { ...profile, [field]: value };
    setProfile(updated);
    await saveProfile(updated);
  };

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
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled) {
      await update("profileImage", result.assets[0].uri);
    }
  };

  const navigateToEdit = (field: keyof UserProfile, label: string) => {
    router.push({
      pathname: "/(app)/edit-details" as any,
      params: { field, initialValue: profile?.[field] ?? "", label },
    });
  };

  const handleCancelSubscription = () => {
    Alert.alert(
      "Cancel subscription",
      "Are you sure you want to cancel premium access? This will revert your account to the free tier.",
      [
        { text: "No", style: "cancel" },
        {
          text: "Yes, cancel",
          style: "destructive",
          onPress: async () => {
            await revoke();
            Alert.alert("Subscription cancelled", "Your premium access has been cancelled.");
          },
        },
      ],
    );
  };

  const avatarSource = profile?.profileImage
    ? { uri: profile.profileImage }
    : {
      uri:
        "https://ui-avatars.com/api/?name=" +
        encodeURIComponent(profile?.name || "User") +
        "&background=29B6F6&color=fff&size=150",
    };

  if (!profile) return null;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={{ width: 28 }} />
        <Text style={styles.headerTitle}>{t("settings_header")}</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.profileSection}>
          <View style={styles.avatarContainer}>
            <Image source={avatarSource} style={styles.avatar} />
            <TouchableOpacity style={styles.editAvatarBtn} onPress={pickImage}>
              <MaterialCommunityIcons name="camera" size={14} color="white" />
            </TouchableOpacity>
          </View>
          <Text style={styles.userName}>{profile.name || "Your Name"}</Text>
          <Text style={styles.patientId}>Patient ID: {profile.patientId}</Text>
        </View>

        {/* Premium Section */}
        <SectionHeader title="Premium Access" icon="crown-outline" color="#F59E0B" />
        {!isHydrated ? (
          <View style={styles.premiumCard}>
            <ActivityIndicator color="#F59E0B" />
          </View>
        ) : isPremium ? (
          <View style={styles.premiumActiveCard}>
            <View style={styles.premiumActiveLeft}>
              <MaterialCommunityIcons name="crown" size={28} color="#F59E0B" />
              <View style={{ marginLeft: 14, flex: 1 }}>
                <Text style={styles.premiumActiveTitle}>Premium Active</Text>
                <Text style={styles.premiumActiveSub}>
                  {planType === 'organisation' ? 'Organisation Plan' : 'Individual Plan'} · Paid via {premiumDetails?.provider === "mtn" ? "MTN Mobile Money" : "Airtel Money"}
                </Text>
                {premiumDetails?.unlockedAt && (
                  <Text style={styles.premiumActiveSub}>
                    Since {new Date(premiumDetails.unlockedAt).toLocaleDateString()}
                  </Text>
                )}
                {premiumDetails?.expiresAt && (
                  <Text style={styles.premiumActiveSub}>
                    Renewal Date: {new Date(premiumDetails.expiresAt).toLocaleDateString()}
                  </Text>
                )}
                {planType && (
                  <Text style={styles.premiumActiveSub}>
                    Amount: UGX {PLAN_PRICES[planType].toLocaleString()}
                  </Text>
                )}
              </View>
            </View>
            <View style={styles.premiumBadge}>
              <Text style={styles.premiumBadgeText}>ACTIVE</Text>
            </View>
            <TouchableOpacity
              style={styles.cancelSubscriptionBtn}
              onPress={handleCancelSubscription}
              disabled={isSyncing}
            >
              <Text style={styles.cancelSubscriptionText}>Cancel Subscription</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.premiumCard}>
            <View style={styles.premiumCardTop}>
              <MaterialCommunityIcons name="crown-outline" size={28} color="#F59E0B" />
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={styles.premiumCardTitle}>Unlock Full Access</Text>
                <Text style={styles.premiumCardSub}>
                  Get unlimited practice sessions, detailed feedback, and more.
                </Text>
              </View>
            </View>
            <View style={styles.premiumProvidersRow}>
              <View style={styles.providerPill}>
                <MaterialCommunityIcons name="cellphone" size={14} color="#FFC107" />
                <Text style={styles.providerPillText}>MTN MoMo</Text>
              </View>
              <View style={styles.providerPill}>
                <MaterialCommunityIcons name="cellphone-wireless" size={14} color="#E53935" />
                <Text style={styles.providerPillText}>Airtel Money</Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.premiumBtn}
              onPress={() => setPaymentModalVisible(true)}
            >
              <MaterialCommunityIcons name="lock-open-outline" size={18} color="white" />
              <Text style={styles.premiumBtnText}>Unlock Premium</Text>
            </TouchableOpacity>
          </View>
        )}

        <SectionHeader title={t("settings_personal")} icon="account-outline" />
        <View style={styles.detailsCard}>
          <DetailItem
            icon="account-circle-outline"
            label="FULL NAME"
            value={profile.name || "Tap to set"}
            onPress={() => navigateToEdit("name", "Full Name")}
          />
          <DetailItem
            icon="email-outline"
            label="EMAIL ACCOUNT"
            value={profile.email || "Tap to set"}
            onPress={() => navigateToEdit("email", "Email")}
          />
          <DetailItem
            icon="phone-outline"
            label="PHONE NUMBER"
            value={profile.phone || "Tap to set"}
            onPress={() => navigateToEdit("phone", "Phone Number")}
          />
          <DetailItem
            icon="home-outline"
            label="HOME ADDRESS"
            value={profile.address || "Tap to set"}
            isLast
            onPress={() => navigateToEdit("address", "Home Address")}
          />
        </View>

        <SectionHeader
          title={t("settings_emergency")}
          icon="alert-circle-outline"
          color="#EF4444"
        />
        <View style={styles.emergencyCard}>
          <View style={styles.emergencyHeader}>
            <Text style={styles.emergencyTitle}>{t("settings_guardian")}</Text>
            <View style={styles.emergencyBadge}>
              <Text style={styles.emergencyBadgeText}>
                {t("settings_emergency_badge")}
              </Text>
            </View>
          </View>
          <Text style={styles.emergencySubtext}>
            {t("settings_primary_contact")}
          </Text>

          <Text style={styles.emergencyLabel}>FULL NAME</Text>
          <TouchableOpacity
            style={styles.emergencyInputBox}
            onPress={() => navigateToEdit("guardianName", "Guardian Name")}
          >
            <Text style={styles.emergencyValue}>
              {profile.guardianName || "Tap to set"}
            </Text>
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
                  navigateToEdit("guardianRelationship", "Relationship")
                }
              >
                <Text style={styles.emergencyValue}>
                  {profile.guardianRelationship || "Tap to set"}
                </Text>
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
                  navigateToEdit("guardianPhone", "Guardian Contact")
                }
              >
                <Text style={styles.emergencyValue}>
                  {profile.guardianPhone || "Tap to set"}
                </Text>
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

        <SectionHeader
          title={t("settings_preferences")}
          icon="cog-outline"
          color="#29B6F6"
        />
        <View style={styles.detailsCard}>
          <PreferenceItem
            icon="format-size"
            title={t("settings_large_text")}
            subtitle={t("settings_large_text_sub")}
            value={largeText}
            onValueChange={setLargeText}
          />
          <PreferenceItem
            icon="contrast-circle"
            title={t("settings_contrast")}
            subtitle={t("settings_contrast_sub")}
            value={highContrast}
            onValueChange={setHighContrast}
          />
          <PreferenceItem
            icon="volume-high"
            title={t("settings_voice")}
            subtitle={t("settings_voice_sub")}
            value={voiceOutput}
            onValueChange={setVoiceOutput}
            isLast
          />
        </View>

        <TouchableOpacity style={styles.saveBtn}>
          <MaterialCommunityIcons name="content-save" size={22} color="white" />
          <Text style={styles.saveBtnText}>{t("settings_save")}</Text>
        </TouchableOpacity>

        <SectionHeader
          title={t("settings_security")}
          icon="shield-lock-outline"
        />
        <View style={styles.detailsCard}>
          <DetailItem
            icon="lock-outline"
            label="PASSWORD"
            value="••••••••••••"
            isLast
            onPress={() => navigateToEdit("password", "Password")}
          />
        </View>

        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={() => router.replace("/(auth)" as any)}
        >
          <MaterialCommunityIcons name="logout" size={22} color="#EF4444" />
          <Text style={styles.logoutText}>{t("settings_signout")}</Text>
        </TouchableOpacity>
      </ScrollView>

      <PaymentModal
        visible={paymentModalVisible}
        onClose={() => setPaymentModalVisible(false)}
        onSuccess={() => setPaymentModalVisible(false)}
      />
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

  // ── Premium styles ──────────────────────────────────────────
  premiumCard: {
    backgroundColor: "white",
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: "#FEF3C7",
    padding: 18,
    gap: 14,
  },
  premiumCardTop: { flexDirection: "row", alignItems: "flex-start" },
  premiumCardTitle: { fontSize: 16, fontWeight: "800", color: "#1E293B" },
  premiumCardSub: { fontSize: 12, color: "#94A3B8", marginTop: 3, lineHeight: 18 },
  premiumProvidersRow: { flexDirection: "row", gap: 10 },
  providerPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#F8FAFC",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  providerPillText: { fontSize: 12, fontWeight: "700", color: "#475569" },
  premiumBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#F59E0B",
    borderRadius: 14,
    paddingVertical: 14,
  },
  premiumBtnText: { color: "white", fontSize: 15, fontWeight: "800" },
  premiumActiveCard: {
    backgroundColor: "#FFFBEB",
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: "#FDE68A",
    padding: 18,
    flexDirection: "column",
    gap: 14,
  },
  premiumActiveLeft: { flexDirection: "row", alignItems: "center", flex: 1 },
  premiumActiveTitle: { fontSize: 16, fontWeight: "800", color: "#92400E" },
  premiumActiveSub: { fontSize: 12, color: "#B45309", marginTop: 2 },
  premiumBadge: {
    alignSelf: "flex-start",
    backgroundColor: "#F59E0B",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  premiumBadgeText: { fontSize: 10, fontWeight: "800", color: "white", letterSpacing: 0.5 },
  cancelSubscriptionBtn: {
    marginTop: 6,
    borderWidth: 1,
    borderColor: "#EF4444",
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: "center",
  },
  cancelSubscriptionText: {
    color: "#EF4444",
    fontWeight: "800",
    fontSize: 14,
  },
});
