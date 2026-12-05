import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LanguageDropdownModal } from "../../components/LanguageDropdownModal";

import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import PaymentModal from "../../components/payment/PaymentModal";
import { useLang } from "../../contexts/LanguageContext";
import { TourAnchor, TourHelpSettings, useSettingsSpotlight, useTourReplay } from "../../src/features/learning/components/PracticeTour";
import { LearningProfileContext } from "../../src/features/learning/components/ExperienceBoundary";
import { useContext } from "react";
import { usePayment } from "../../hooks/usePayment";
import { getProfile, saveProfile, alertSaveResult, UserProfile } from "../../utils/profile";
import {
  getMyOrganizationDetails,
  joinOrganizationByCode,
  OrganizationInfo,
} from "../../services/organization.service";
import { refreshAccess } from "../../services/subscription.service";
import { openFeedbackForm } from "../../services/feedback_config.service";

export default function SettingsScreen() {
  const router = useRouter();
  const { t } = useLang();
  const child = useContext(LearningProfileContext)?.audience === 'child';
  const replay = useTourReplay();
  const spotlight = useSettingsSpotlight();
  const scroll = useRef<ScrollView>(null);
  const reveal = useCallback(() => {
    if (spotlight === 'logout') scroll.current?.scrollToEnd({ animated: false });
    else if (spotlight) scroll.current?.scrollTo({ y: 0, animated: false });
  }, [spotlight]);
  useEffect(reveal, [reveal]);
  const [largeText, setLargeText] = useState(true);
  const [highContrast, setHighContrast] = useState(false);
  const [voiceOutput, setVoiceOutput] = useState(true);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const { isPremium, planType, premiumDetails, isHydrated, isSyncing, accessError } = usePayment();

  // Organization state
  const [orgInfo, setOrgInfo] = useState<OrganizationInfo | null>(null);
  const [orgCodeInput, setOrgCodeInput] = useState("");
  const [redeemingCode, setRedeemingCode] = useState(false);
  const [showCodeInput, setShowCodeInput] = useState(false);

  // Load preferences on mount
  useEffect(() => {
    import("@react-native-async-storage/async-storage").then(({ default: AsyncStorage }) => {
      AsyncStorage.getItem("app_prefs").then(stored => {
        if (stored) {
          try {
            const p = JSON.parse(stored);
            if (typeof p.largeText === 'boolean') setLargeText(p.largeText);
            if (typeof p.highContrast === 'boolean') setHighContrast(p.highContrast);
            if (typeof p.voiceOutput === 'boolean') setVoiceOutput(p.voiceOutput);
          } catch (e) {
            console.error("Failed to parse prefs", e);
          }
        }
      });
    });
  }, []);

  const updatePref = async (key: string, value: boolean) => {
    if (key === "largeText") setLargeText(value);
    if (key === "highContrast") setHighContrast(value);
    if (key === "voiceOutput") setVoiceOutput(value);

    try {
      const AsyncStorage = (await import("@react-native-async-storage/async-storage")).default;
      const stored = await AsyncStorage.getItem("app_prefs");
      const p = stored ? JSON.parse(stored) : {};
      p[key] = value;
      await AsyncStorage.setItem("app_prefs", JSON.stringify(p));
    } catch (e) {
      console.error("Failed to save prefs", e);
    }
  };

  // Reload profile, organization details, and subscription state every time screen comes into focus
  useFocusEffect(
    useCallback(() => {
      getProfile().then(setProfile);
      getMyOrganizationDetails().then(setOrgInfo);
      void refreshAccess().catch(() => undefined);
    }, [])
  );

  const handleRedeemOrgCode = async () => {
    if (!orgCodeInput.trim()) {
      Alert.alert("Error", "Please enter an organization code.");
      return;
    }

    setRedeemingCode(true);
    try {
      const result = await joinOrganizationByCode(orgCodeInput);
      if (result.success) {
        Alert.alert("Organization Activated!", result.message);
        setOrgCodeInput("");
        setShowCodeInput(false);
        const updatedOrg = await getMyOrganizationDetails();
        setOrgInfo(updatedOrg);
      } else {
        Alert.alert("Organization Code", result.message);
      }
    } catch (err: any) {
      Alert.alert("Error", err.message || "Failed to redeem code.");
    } finally {
      setRedeemingCode(false);
    }
  };



  const navigateToEdit = (field: keyof UserProfile, label: string) => {
    router.push({
      pathname: "/(app)/edit-details" as any,
      params: { field, initialValue: profile?.[field] ?? "", label },
    });
  };



  if (!profile) return null;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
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
          <Text style={styles.headerTitle}>{t("settings_header") || "Settings"}</Text>
          <Text style={styles.headerSub}>Preferences & Subscription</Text>
        </View>

        <LanguageDropdownModal />
      </View>

      <ScrollView
        ref={scroll}
        onContentSizeChange={reveal}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.profileSection}>

          <Text style={styles.userName}>{profile.name || "Your Name"}</Text>
          <TourAnchor id="preferences"><TouchableOpacity accessibilityRole="button" style={{padding:12}} onPress={()=>router.push('/(app)/intake')}>
            <Text style={{color:'#0284C7',fontWeight:'700'}}>Learner setup & communication preferences</Text>
          </TouchableOpacity></TourAnchor>
        </View>

        <TourHelpSettings onReplay={() => {
          replay();
          router.navigate(child ? '/(app)/learning-today' : '/(app)/home');
        }} />

        {/* Premium Section */}
        <SectionHeader title="Premium Access" icon="crown-outline" color="#F59E0B" />
        {!isHydrated || isSyncing && !isPremium ? (
          <View style={styles.premiumCard}>
            <ActivityIndicator color="#F59E0B" />
          </View>
        ) : accessError ? (
          <View style={styles.premiumCard}><Text>{accessError}</Text>
            <TouchableOpacity accessibilityRole="button" onPress={() => { void refreshAccess().catch(() => undefined); }}><Text>Retry access check</Text></TouchableOpacity>
          </View>
        ) : (isPremium && planType === 'organisation') ? (
          <View style={styles.orgSponsoredCard}>
            <View style={styles.cardHeaderRow}>
              <MaterialCommunityIcons name="office-building" size={26} color="#0284C7" />
              <View style={{ flex: 1, paddingHorizontal: 10 }}>
                <Text style={styles.orgSponsoredTitle}>Organization Sponsored Pro</Text>
              </View>
              <View style={styles.orgBadge}>
                <Text style={styles.orgBadgeText}>SPONSORED</Text>
              </View>
            </View>
            <View style={{ marginTop: 8 }}>
              <Text style={styles.orgSponsoredSub}>
                Full Access Sponsored by <Text style={{ fontWeight: '700', color: '#0369A1' }}>{orgInfo?.name || 'your organization'}</Text>
              </Text>
              <Text style={styles.orgSponsoredSub}>
                {orgInfo ? `Code: ${orgInfo.orgCode} · ` : ''}Status: Active
              </Text>
            </View>
          </View>
        ) : isPremium ? (
          <View style={styles.premiumActiveCard}>
            <View style={styles.cardHeaderRow}>
              <MaterialCommunityIcons name="crown" size={26} color="#F59E0B" />
              <View style={{ flex: 1, paddingHorizontal: 10 }}>
                <Text style={styles.premiumActiveTitle}>Individual Pro Active</Text>
              </View>
              <View style={styles.premiumBadge}>
                <Text style={styles.premiumBadgeText}>ACTIVE</Text>
              </View>
            </View>
            <View style={{ marginTop: 8 }}>
              <Text style={styles.premiumActiveSub}>
                Individual Plan · Paid via {premiumDetails?.provider === "airtel" ? "Airtel Money" : "MTN Mobile Money"}
              </Text>
              {premiumDetails?.unlockedAt && (
                <Text style={styles.premiumActiveSub}>
                  Since {new Date(premiumDetails.unlockedAt).toLocaleDateString()}
                </Text>
              )}
            </View>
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

        {/* Organization & NGO Package Section */}
        <SectionHeader title="Organization & NGO Access" icon="domain" color="#0284C7" />
        {orgInfo ? (
          <View style={styles.orgActiveCard}>
            <View style={styles.cardHeaderRow}>
              <MaterialCommunityIcons name="office-building" size={26} color="#0284C7" />
              <View style={{ flex: 1, paddingHorizontal: 10 }}>
                <Text style={styles.orgActiveTitle} numberOfLines={2}>{orgInfo.name}</Text>
              </View>
              <View style={styles.orgBadge}>
                <Text style={styles.orgBadgeText}>ENROLLED</Text>
              </View>
            </View>
            <View style={{ marginTop: 8 }}>
              <Text style={styles.orgActiveSub}>Code: {orgInfo.orgCode}</Text>
              <Text style={styles.orgActiveSub}>Status: {orgInfo.status.toUpperCase()}</Text>
            </View>
          </View>
        ) : (
          <View style={styles.orgCard}>
            <View style={styles.orgCardTop}>
              <MaterialCommunityIcons name="office-building" size={28} color="#0284C7" />
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={styles.orgCardTitle}>Join an Organization</Text>
                <Text style={styles.orgCardSub}>
                  Have an NGO or clinic code? Enter your code to unlock free sponsored access.
                </Text>
              </View>
            </View>

            {showCodeInput ? (
              <View style={{ gap: 10, marginTop: 6 }}>
                <TextInput
                  style={styles.orgInput}
                  placeholder="Enter Code (e.g. NGO-CARE-2026)"
                  placeholderTextColor="#94A3B8"
                  value={orgCodeInput}
                  onChangeText={(val) => setOrgCodeInput(val.toUpperCase())}
                  autoCapitalize="characters"
                />
                <View style={{ flexDirection: "row", gap: 10 }}>
                  <TouchableOpacity
                    style={[styles.orgBtn, { backgroundColor: "#0284C7", flex: 1 }]}
                    onPress={handleRedeemOrgCode}
                    disabled={redeemingCode}
                  >
                    {redeemingCode ? (
                      <ActivityIndicator color="white" size="small" />
                    ) : (
                      <>
                        <MaterialCommunityIcons name="check-circle-outline" size={18} color="white" />
                        <Text style={styles.orgBtnText}>Activate Code</Text>
                      </>
                    )}
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.orgBtn, { backgroundColor: "#E2E8F0", width: 80 }]}
                    onPress={() => setShowCodeInput(false)}
                  >
                    <Text style={[styles.orgBtnText, { color: "#475569" }]}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <TouchableOpacity
                style={[styles.orgBtn, { backgroundColor: "#0284C7" }]}
                onPress={() => setShowCodeInput(true)}
              >
                <MaterialCommunityIcons name="ticket-confirmation-outline" size={18} color="white" />
                <Text style={styles.orgBtnText}>Redeem Organization Code</Text>
              </TouchableOpacity>
            )}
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
            onValueChange={(v: boolean) => updatePref("largeText", v)}
          />
          <PreferenceItem
            icon="contrast-circle"
            title={t("settings_contrast")}
            subtitle={t("settings_contrast_sub")}
            value={highContrast}
            onValueChange={(v: boolean) => updatePref("highContrast", v)}
          />
          <PreferenceItem
            icon="volume-high"
            title={t("settings_voice")}
            subtitle={t("settings_voice_sub")}
            value={voiceOutput}
            onValueChange={(v: boolean) => updatePref("voiceOutput", v)}
            isLast
          />
        </View>

        <TouchableOpacity style={styles.saveBtn} onPress={async () => {
          if (profile) {
            const result = await saveProfile(profile);
            alertSaveResult(result);
          }
        }}>
          <MaterialCommunityIcons name="content-save" size={22} color="white" />
          <Text style={styles.saveBtnText}>{t("settings_save")}</Text>
        </TouchableOpacity>

        <SectionHeader
          title="Beta Feedback & Support"
          icon="message-draw"
        />
        <View style={styles.detailsCard}>
          <TouchableOpacity
            style={styles.detailItem}
            onPress={() => openFeedbackForm()}
            activeOpacity={0.7}
          >
            <View style={[styles.detailIconBox, { backgroundColor: "#E0F2FE" }]}>
              <MaterialCommunityIcons name="comment-text-outline" size={20} color="#0284C7" />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ fontSize: 15, fontWeight: "700", color: "#1E293B" }}>
                Give Feedback / Share Your Views
              </Text>
              <Text style={{ fontSize: 12, color: "#64748B", marginTop: 2 }}>
                Help us improve Tuwaye AI during beta testing
              </Text>
            </View>
            <MaterialCommunityIcons name="open-in-new" size={18} color="#0284C7" />
          </TouchableOpacity>
        </View>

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
            onPress={() => navigateToEdit("password" as any, "Password")}
          />
        </View>

        <TourAnchor id="logout"><TouchableOpacity
          style={styles.logoutBtn}
          onPress={() => router.push("/(app)/logout")}
        >
          <MaterialCommunityIcons name="logout" size={22} color="#EF4444" />
          <Text style={styles.logoutText}>{t("settings_signout")}</Text>
        </TouchableOpacity></TourAnchor>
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
    paddingVertical: 12,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  backBtn: { padding: 4 },
  headerTitleWrap: { alignItems: "center" },
  headerTitle: { fontSize: 18, fontWeight: "800", color: "#0F172A" },
  headerSub: { fontSize: 11, fontWeight: "600", color: "#64748B" },
  scrollContent: { padding: 20, width: '100%', maxWidth: 800, alignSelf: 'center' },
  profileSection: { alignItems: "center", marginBottom: 25 },

  userName: {
    fontSize: 22,
    fontWeight: "800",
    color: "#1E293B",
    marginTop: 15,
  },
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
  cardHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  premiumActiveCard: {
    backgroundColor: "#FFFBEB",
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: "#FDE68A",
    padding: 16,
  },
  premiumActiveTitle: { fontSize: 16, fontWeight: "800", color: "#92400E" },
  premiumActiveSub: { fontSize: 12, color: "#B45309", marginTop: 2 },
  premiumBadge: {
    backgroundColor: "#F59E0B",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  premiumBadgeText: { fontSize: 10, fontWeight: "800", color: "white", letterSpacing: 0.5 },

  // Organization sponsored styles
  orgSponsoredCard: {
    backgroundColor: "#F0F9FF",
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: "#BAE6FD",
    padding: 16,
  },
  orgSponsoredTitle: { fontSize: 16, fontWeight: "800", color: "#0369A1" },
  orgSponsoredSub: { fontSize: 12, color: "#0284C7", marginTop: 2 },

  // ── Organization styles ─────────────────────────────────────
  orgCard: {
    backgroundColor: "white",
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: "#E0F2FE",
    padding: 18,
    gap: 14,
  },
  orgCardTop: { flexDirection: "row", alignItems: "flex-start" },
  orgCardTitle: { fontSize: 16, fontWeight: "800", color: "#1E293B" },
  orgCardSub: { fontSize: 12, color: "#94A3B8", marginTop: 3, lineHeight: 18 },
  orgBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 14,
    paddingVertical: 12,
  },
  orgBtnText: { color: "white", fontSize: 14, fontWeight: "800" },
  orgActiveCard: {
    backgroundColor: "#F0F9FF",
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: "#BAE6FD",
    padding: 16,
  },
  orgActiveTitle: { fontSize: 16, fontWeight: "800", color: "#0369A1" },
  orgActiveSub: { fontSize: 12, color: "#0284C7", marginTop: 2 },
  orgBadge: {
    backgroundColor: "#0284C7",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  orgBadgeText: { fontSize: 10, fontWeight: "800", color: "white", letterSpacing: 0.5 },
  orgInput: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: "#0F172A",
    fontWeight: "600",
  },
});
