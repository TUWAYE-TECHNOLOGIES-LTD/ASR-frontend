import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { IS_SUPABASE_CONFIGURED, DEV_AUTH_BYPASS } from "../../constants/config";
import { useLang } from "../../contexts/LanguageContext";
import { useAuth } from "../../hooks/useAuth";

export default function SignupScreen() {
  const router = useRouter();
  const { t } = useLang();
  const { signUp, isLoading, error, isAuthenticated } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [guardianRelationship, setGuardianRelationship] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState<"male" | "female" | "">("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    if (isAuthenticated) {
      router.replace("/(app)/home" as any);
    }
  }, [isAuthenticated, router]);

  const handleSignup = async () => {
    try {
      const user = await signUp({
        email,
        password,
        fullName,
        phone,
        guardianName,
        guardianPhone,
        guardianRelationship,
        age,
        gender,
      } as any);
      if (user) {
        router.replace("/(app)/home" as any);
      }
    } catch {
      // error shown via hook
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <MaterialCommunityIcons
            name="chevron-left"
            size={32}
            color="#29B6F6"
          />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("signup_header")}</Text>
        <View style={{ width: 32 }} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.heroTitle}>{t("signup_title")}</Text>
          <Text style={styles.heroSub}>{t("signup_sub")}</Text>

          {!IS_SUPABASE_CONFIGURED && !DEV_AUTH_BYPASS ? (
            <Text style={styles.configError}>
              Supabase URL is missing or invalid in .env. Copy Project URL from
              Supabase Dashboard → Settings → API, then restart Expo with -c.
            </Text>
          ) : null}

          <View style={styles.sectionHeader}>
            <MaterialCommunityIcons
              name="account-outline"
              size={20}
              color="#29B6F6"
            />
            <Text style={styles.sectionLabel}>{t("signup_personal")}</Text>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>{t("signup_fullname")}</Text>
            <View style={styles.inputWrapper}>
              <MaterialCommunityIcons
                name="account-outline"
                size={20}
                color="#94A3B8"
                style={styles.inputIcon}
              />
              <TextInput
                placeholder={t("signup_fullname_placeholder")}
                style={styles.input}
                placeholderTextColor="#94A3B8"
                value={fullName}
                onChangeText={setFullName}
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>{t("signup_email")}</Text>
            <View style={styles.inputWrapper}>
              <MaterialCommunityIcons
                name="email-outline"
                size={20}
                color="#94A3B8"
                style={styles.inputIcon}
              />
              <TextInput
                placeholder="john@example.com"
                style={styles.input}
                placeholderTextColor="#94A3B8"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>{t("signup_contact")}</Text>
            <View style={styles.inputWrapper}>
              <MaterialCommunityIcons
                name="phone-outline"
                size={20}
                color="#94A3B8"
                style={styles.inputIcon}
              />
              <TextInput
                placeholder="+256 700 000000"
                style={styles.input}
                placeholderTextColor="#94A3B8"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
              />
            </View>
          </View>

          {/* Age + Gender row */}
          <View style={styles.rowGroup}>
            {/* Age */}
            <View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}>
              <Text style={styles.inputLabel}>Age</Text>
              <View style={styles.inputWrapper}>
                <MaterialCommunityIcons name="cake-variant-outline" size={20} color="#94A3B8" style={styles.inputIcon} />
                <TextInput
                  value={age}
                  onChangeText={setAge}
                  placeholder="e.g. 12"
                  style={styles.input}
                  placeholderTextColor="#94A3B8"
                  keyboardType="number-pad"
                  maxLength={3}
                />
              </View>
            </View>

            {/* Gender */}
            <View style={[styles.inputGroup, { flex: 1.4 }]}>
              <Text style={styles.inputLabel}>Gender</Text>
              <View style={styles.genderRow}>
                <TouchableOpacity
                  style={[
                    styles.genderBtn,
                    gender === "male" && styles.genderBtnActive,
                  ]}
                  onPress={() => setGender("male")}
                  activeOpacity={0.8}
                >
                  <MaterialCommunityIcons
                    name="gender-male"
                    size={18}
                    color={gender === "male" ? "white" : "#64748B"}
                  />
                  <Text style={[styles.genderBtnText, gender === "male" && styles.genderBtnTextActive]}>
                    Male
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.genderBtn,
                    gender === "female" && styles.genderBtnActiveF,
                  ]}
                  onPress={() => setGender("female")}
                  activeOpacity={0.8}
                >
                  <MaterialCommunityIcons
                    name="gender-female"
                    size={18}
                    color={gender === "female" ? "white" : "#64748B"}
                  />
                  <Text style={[styles.genderBtnText, gender === "female" && styles.genderBtnTextActive]}>
                    Female
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Avatar preview hint */}
          {(age !== "" || gender !== "") && (
            <View style={styles.avatarHint}>
              <Text style={styles.avatarHintText}>
                {(() => {
                  const a = parseInt(age, 10);
                  if (!isNaN(a) && a < 15) return "👦🏾 Kid avatar will be used for your account";
                  if (gender === "female")  return "👩🏿 Female avatar will be used for your account";
                  if (gender === "male")    return "👨🏾 Male avatar will be used for your account";
                  return "Fill in age & gender to assign your avatar";
                })()}
              </Text>
            </View>
          )}

          <View style={styles.guardianCard}>
            <View style={styles.sectionHeader}>
              <MaterialCommunityIcons
                name="heart-outline"
                size={20}
                color="#64748B"
              />
              <Text style={[styles.sectionLabel, { color: "#64748B" }]}>
                {t("signup_guardian_section")}
              </Text>
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t("signup_guardian_name")}</Text>
              <TextInput
                placeholder={t("signup_guardian_name_placeholder")}
                style={styles.cardInput}
                placeholderTextColor="#94A3B8"
                value={guardianName}
                onChangeText={setGuardianName}
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                {t("signup_guardian_contact")}
              </Text>
              <TextInput
                placeholder={t("signup_guardian_contact_placeholder")}
                style={styles.cardInput}
                placeholderTextColor="#94A3B8"
                value={guardianPhone}
                onChangeText={setGuardianPhone}
                keyboardType="phone-pad"
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t("signup_relationship")}</Text>
              <TextInput
                placeholder={t("signup_relationship_placeholder")}
                style={styles.cardInput}
                placeholderTextColor="#94A3B8"
                value={guardianRelationship}
                onChangeText={setGuardianRelationship}
              />
            </View>
          </View>

          <View style={[styles.sectionHeader, { marginTop: 20 }]}>
            <MaterialCommunityIcons
              name="shield-check-outline"
              size={20}
              color="#29B6F6"
            />
            <Text style={styles.sectionLabel}>{t("signup_security")}</Text>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>{t("signup_password")}</Text>
            <View style={styles.inputWrapper}>
              <TextInput
                placeholder={t("signup_password_placeholder")}
                style={styles.input}
                secureTextEntry={!showPassword}
                placeholderTextColor="#94A3B8"
                value={password}
                onChangeText={setPassword}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <MaterialCommunityIcons
                  name={showPassword ? "eye-outline" : "eye-off-outline"}
                  size={20}
                  color="#94A3B8"
                />
              </TouchableOpacity>
            </View>
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <TouchableOpacity
            style={[styles.signupBtn, isLoading && styles.btnDisabled]}
            onPress={handleSignup}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.signupBtnText}>{t("signup_btn")}</Text>
            )}
          </TouchableOpacity>

          <Text style={styles.termsText}>
            {t("signup_terms")}
            <Text style={styles.link}>{t("signup_terms_link1")}</Text>
            {t("signup_terms_and")}
            <Text style={styles.link}>{t("signup_terms_link2")}</Text>.
          </Text>

          <TouchableOpacity onPress={() => router.push("/(auth)/login")}>
            <Text style={styles.loginLink}>
              {t("signup_have_account")}
              <Text style={styles.link}>{t("signup_login_link")}</Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F0F9FF" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  headerTitle: { fontSize: 18, fontWeight: "700", color: "#1E293B" },
  scrollContent: { paddingHorizontal: 24, paddingBottom: 40 },
  heroTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: "#1E293B",
    marginBottom: 8,
  },
  heroSub: { fontSize: 15, color: "#64748B", marginBottom: 24, lineHeight: 22 },
  configError: {
    color: "#DC2626",
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 16,
    textAlign: "center",
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  sectionLabel: { fontSize: 16, fontWeight: "700", color: "#1E293B" },
  inputGroup: { marginBottom: 14 },
  inputLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#475569",
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 54,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  inputIcon: { marginRight: 8 },
  input: { flex: 1, fontSize: 16, color: "#1E293B" },

  rowGroup: { flexDirection: "row", alignItems: "flex-start", marginBottom: 0 },
  genderRow: { flexDirection: "row", gap: 8, height: 50 },
  genderBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: "white",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    height: 50,
  },
  genderBtnActive: { backgroundColor: "#29B6F6", borderColor: "#29B6F6" },
  genderBtnActiveF: { backgroundColor: "#EC4899", borderColor: "#EC4899" },
  genderBtnText: { fontSize: 13, fontWeight: "600", color: "#64748B" },
  genderBtnTextActive: { color: "white" },

  avatarHint: {
    backgroundColor: "#EFF6FF",
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderLeftWidth: 3,
    borderLeftColor: "#29B6F6",
  },
  avatarHintText: { fontSize: 13, color: "#1E40AF", fontWeight: "600" },
  guardianCard: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 16,
    marginTop: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  cardInput: {
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    fontSize: 16,
    color: "#1E293B",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  errorText: {
    color: "#DC2626",
    marginBottom: 12,
    fontSize: 14,
    textAlign: "center",
  },
  signupBtn: {
    backgroundColor: "#29B6F6",
    height: 56,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 8,
  },
  btnDisabled: { opacity: 0.7 },
  signupBtnText: { color: "white", fontSize: 17, fontWeight: "700" },
  termsText: {
    marginTop: 16,
    fontSize: 12,
    color: "#94A3B8",
    textAlign: "center",
    lineHeight: 18,
  },
  link: { color: "#29B6F6", fontWeight: "700" },
  loginLink: {
    marginTop: 20,
    textAlign: "center",
    color: "#64748B",
    fontSize: 14,
  },
});
