import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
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
import { useLang } from "../../contexts/LanguageContext";
import { saveProfile } from "../../utils/profile";

export default function SignupScreen() {
  const router = useRouter();
  const { t } = useLang();
  const [showPassword, setShowPassword]   = useState(false);

  // ── Form state ──────────────────────────────────────────────────────────────
  const [fullName, setFullName]           = useState("");
  const [email, setEmail]                 = useState("");
  const [phone, setPhone]                 = useState("");
  const [age, setAge]                     = useState("");
  const [gender, setGender]               = useState<"male" | "female" | "">("");
  const [guardianName, setGuardianName]   = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [relationship, setRelationship]   = useState("");
  const [password, setPassword]           = useState("");

  // ── Submit ──────────────────────────────────────────────────────────────────
  const handleSignup = async () => {
    await saveProfile({
      name:                 fullName,
      email,
      phone,
      age,
      gender,
      guardianName,
      guardianPhone,
      guardianRelationship: relationship,
    });
    router.replace("/(app)/home" as any);
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <MaterialCommunityIcons name="chevron-left" size={32} color="#29B6F6" />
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

          {/* ── Personal Details ── */}
          <View style={styles.sectionHeader}>
            <MaterialCommunityIcons name="account-outline" size={20} color="#29B6F6" />
            <Text style={styles.sectionLabel}>{t("signup_personal")}</Text>
          </View>

          {/* Full name */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>{t("signup_fullname")}</Text>
            <View style={styles.inputWrapper}>
              <MaterialCommunityIcons name="account-outline" size={20} color="#94A3B8" style={styles.inputIcon} />
              <TextInput
                value={fullName}
                onChangeText={setFullName}
                placeholder={t("signup_fullname_placeholder")}
                style={styles.input}
                placeholderTextColor="#94A3B8"
              />
            </View>
          </View>

          {/* Email */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>{t("signup_email")}</Text>
            <View style={styles.inputWrapper}>
              <MaterialCommunityIcons name="email-outline" size={20} color="#94A3B8" style={styles.inputIcon} />
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="john@example.com"
                style={styles.input}
                placeholderTextColor="#94A3B8"
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
          </View>

          {/* Phone */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>{t("signup_contact")}</Text>
            <View style={styles.inputWrapper}>
              <MaterialCommunityIcons name="phone-outline" size={20} color="#94A3B8" style={styles.inputIcon} />
              <TextInput
                value={phone}
                onChangeText={setPhone}
                placeholder="+256 700 000000"
                style={styles.input}
                placeholderTextColor="#94A3B8"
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

          {/* ── Guardian ── */}
          <View style={styles.guardianCard}>
            <View style={styles.sectionHeader}>
              <MaterialCommunityIcons name="heart-outline" size={20} color="#64748B" />
              <Text style={[styles.sectionLabel, { color: "#64748B" }]}>
                {t("signup_guardian_section")}
              </Text>
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t("signup_guardian_name")}</Text>
              <TextInput
                value={guardianName}
                onChangeText={setGuardianName}
                placeholder={t("signup_guardian_name_placeholder")}
                style={styles.cardInput}
                placeholderTextColor="#94A3B8"
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t("signup_guardian_contact")}</Text>
              <TextInput
                value={guardianPhone}
                onChangeText={setGuardianPhone}
                placeholder={t("signup_guardian_contact_placeholder")}
                style={styles.cardInput}
                placeholderTextColor="#94A3B8"
                keyboardType="phone-pad"
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t("signup_relationship")}</Text>
              <TextInput
                value={relationship}
                onChangeText={setRelationship}
                placeholder={t("signup_relationship_placeholder")}
                style={styles.cardInput}
                placeholderTextColor="#94A3B8"
              />
            </View>
          </View>

          {/* ── Security ── */}
          <View style={[styles.sectionHeader, { marginTop: 20 }]}>
            <MaterialCommunityIcons name="shield-check-outline" size={20} color="#29B6F6" />
            <Text style={styles.sectionLabel}>{t("signup_security")}</Text>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>{t("signup_password")}</Text>
            <View style={styles.inputWrapper}>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder={t("signup_password_placeholder")}
                style={styles.input}
                secureTextEntry={!showPassword}
                placeholderTextColor="#94A3B8"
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

          {/* Sign up button */}
          <TouchableOpacity style={styles.signupBtn} onPress={handleSignup}>
            <Text style={styles.signupBtnText}>{t("signup_btn")}</Text>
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
  container:      { flex: 1, backgroundColor: "#F0F9FF" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 15,
    height: 60,
    backgroundColor: "white",
  },
  headerTitle:    { fontSize: 18, fontWeight: "700", color: "#1E293B" },
  scrollContent:  { padding: 25 },
  heroTitle:      { fontSize: 24, fontWeight: "800", color: "#1E293B", marginBottom: 8 },
  heroSub:        { fontSize: 14, color: "#64748B", lineHeight: 20, marginBottom: 25 },
  sectionHeader:  { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 15 },
  sectionLabel:   { fontSize: 12, fontWeight: "800", color: "#29B6F6", letterSpacing: 0.5 },
  inputGroup:     { marginBottom: 15 },
  inputLabel:     { fontSize: 13, fontWeight: "600", color: "#475569", marginBottom: 8 },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    borderRadius: 12,
    paddingHorizontal: 15,
    height: 50,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  inputIcon:      { marginRight: 10 },
  input:          { flex: 1, fontSize: 15, color: "#1E293B" },

  // ── Age + gender row ──
  rowGroup:       { flexDirection: "row", alignItems: "flex-start", marginBottom: 0 },
  genderRow:      { flexDirection: "row", gap: 8, height: 50 },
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
  genderBtnActive:     { backgroundColor: "#29B6F6", borderColor: "#29B6F6" },
  genderBtnActiveF:    { backgroundColor: "#EC4899", borderColor: "#EC4899" },
  genderBtnText:       { fontSize: 13, fontWeight: "600", color: "#64748B" },
  genderBtnTextActive: { color: "white" },

  // ── Avatar hint ──
  avatarHint: {
    backgroundColor: "#EFF6FF",
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderLeftWidth: 3,
    borderLeftColor: "#29B6F6",
  },
  avatarHintText: { fontSize: 13, color: "#1E40AF", fontWeight: "600" },

  // ── Guardian card ──
  guardianCard: {
    backgroundColor: "#F8FAFC",
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginTop: 10,
  },
  cardInput: {
    backgroundColor: "white",
    borderRadius: 12,
    paddingHorizontal: 15,
    height: 50,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    fontSize: 15,
    color: "#1E293B",
  },

  // ── Bottom ──
  signupBtn: {
    backgroundColor: "#29B6F6",
    height: 55,
    borderRadius: 15,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 30,
    elevation: 2,
  },
  signupBtnText:  { color: "white", fontSize: 18, fontWeight: "bold" },
  termsText:      { textAlign: "center", fontSize: 11, color: "#64748B", marginTop: 20, lineHeight: 16 },
  loginLink:      { textAlign: "center", fontSize: 14, color: "#64748B", marginTop: 25 },
  link:           { color: "#29B6F6", fontWeight: "700" },
});
