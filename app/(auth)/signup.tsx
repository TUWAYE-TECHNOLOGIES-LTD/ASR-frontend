import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLang } from "../../contexts/LanguageContext";

export default function SignupScreen() {
  const router = useRouter();
  const { t } = useLang();
  const [showPassword, setShowPassword] = useState(false);

  return (
    <SafeAreaView style={styles.container}>
      {/* Header with Back Button */}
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

          <View style={styles.sectionHeader}>
            <MaterialCommunityIcons name="account-outline" size={20} color="#29B6F6" />
            <Text style={styles.sectionLabel}>{t("signup_personal")}</Text>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>{t("signup_fullname")}</Text>
            <View style={styles.inputWrapper}>
              <MaterialCommunityIcons name="account-outline" size={20} color="#94A3B8" style={styles.inputIcon} />
              <TextInput placeholder={t("signup_fullname_placeholder")} style={styles.input} placeholderTextColor="#94A3B8" />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>{t("signup_email")}</Text>
            <View style={styles.inputWrapper}>
              <MaterialCommunityIcons name="email-outline" size={20} color="#94A3B8" style={styles.inputIcon} />
              <TextInput placeholder="john@example.com" style={styles.input} placeholderTextColor="#94A3B8" />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>{t("signup_contact")}</Text>
            <View style={styles.inputWrapper}>
              <MaterialCommunityIcons name="phone-outline" size={20} color="#94A3B8" style={styles.inputIcon} />
              <TextInput placeholder="+256 700 000000" style={styles.input} placeholderTextColor="#94A3B8" />
            </View>
          </View>

          <View style={styles.guardianCard}>
            <View style={styles.sectionHeader}>
              <MaterialCommunityIcons name="heart-outline" size={20} color="#64748B" />
              <Text style={[styles.sectionLabel, { color: "#64748B" }]}>{t("signup_guardian_section")}</Text>
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t("signup_guardian_name")}</Text>
              <TextInput placeholder={t("signup_guardian_name_placeholder")} style={styles.cardInput} placeholderTextColor="#94A3B8" />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t("signup_guardian_contact")}</Text>
              <TextInput placeholder={t("signup_guardian_contact_placeholder")} style={styles.cardInput} placeholderTextColor="#94A3B8" />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t("signup_relationship")}</Text>
              <TextInput placeholder={t("signup_relationship_placeholder")} style={styles.cardInput} placeholderTextColor="#94A3B8" />
            </View>
          </View>

          <View style={[styles.sectionHeader, { marginTop: 20 }]}>
            <MaterialCommunityIcons name="shield-check-outline" size={20} color="#29B6F6" />
            <Text style={styles.sectionLabel}>{t("signup_security")}</Text>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>{t("signup_password")}</Text>
            <View style={styles.inputWrapper}>
              <TextInput placeholder={t("signup_password_placeholder")} style={styles.input} secureTextEntry={!showPassword} placeholderTextColor="#94A3B8" />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <MaterialCommunityIcons name={showPassword ? "eye-outline" : "eye-off-outline"} size={20} color="#94A3B8" />
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity style={styles.signupBtn} onPress={() => router.replace("/(app)/home" as any)}>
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
              {t("signup_have_account")}<Text style={styles.link}>{t("signup_login_link")}</Text>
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
    paddingHorizontal: 15,
    height: 60,
    backgroundColor: "white",
  },
  headerTitle: { fontSize: 18, fontWeight: "700", color: "#1E293B" },
  scrollContent: { padding: 25 },
  heroTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: "#1E293B",
    marginBottom: 8,
  },
  heroSub: { fontSize: 14, color: "#64748B", lineHeight: 20, marginBottom: 25 },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 15,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: "800",
    color: "#29B6F6",
    letterSpacing: 0.5,
  },
  inputGroup: { marginBottom: 15 },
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
    borderRadius: 12,
    paddingHorizontal: 15,
    height: 50,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, fontSize: 15, color: "#1E293B" },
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
  signupBtn: {
    backgroundColor: "#29B6F6",
    height: 55,
    borderRadius: 15,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 30,
    elevation: 2,
  },
  signupBtnText: { color: "white", fontSize: 18, fontWeight: "bold" },
  termsText: {
    textAlign: "center",
    fontSize: 11,
    color: "#64748B",
    marginTop: 20,
    lineHeight: 16,
  },
  loginLink: {
    textAlign: "center",
    fontSize: 14,
    color: "#64748B",
    marginTop: 25,
  },
  link: { color: "#29B6F6", fontWeight: "700" },
});
