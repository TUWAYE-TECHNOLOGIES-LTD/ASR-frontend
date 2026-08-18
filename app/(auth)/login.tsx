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
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { DEV_AUTH_BYPASS, IS_SUPABASE_CONFIGURED } from "../../constants/config";
import { useLang } from "../../contexts/LanguageContext";
import { useAuth } from "../../hooks/useAuth";
import { LanguageDropdownModal } from "../../components/LanguageDropdownModal";
export default function LoginScreen() {
  const router = useRouter();
  const { t } = useLang();
  const { login, isLoading, error, isAuthenticated } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");



  const handleLogin = async () => {
    try {
      await login(email, password);
      // Let's get the profile to check the role
      const { getProfile } = require("../../utils/profile");
      const profile = await getProfile();
      if (profile.role === "therapist") {
        router.replace("/(therapist)/dashboard" as any);
      } else {
        router.replace("/(app)/home" as any);
      }
    } catch {
      // error surfaced via hook
    }
  };

  const showConfigHint = DEV_AUTH_BYPASS && !email && !password;
  const showConfigError =
    !IS_SUPABASE_CONFIGURED && !DEV_AUTH_BYPASS;

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Language selector — top right */}
          <View style={styles.langRow}>
            <LanguageDropdownModal />
          </View>

          <Text style={styles.brandTitle}>TUWAYE AI</Text>

          <View style={styles.logoBox}>
            <Image
              source={require("../../assets/images/tuwayelogo.png")}
              style={styles.logoImage}
              resizeMode="contain"
            />
          </View>

          <Text style={styles.tagline}>{t("login_tagline")}</Text>

          {showConfigHint ? (
            <Text style={styles.devHint}>
              Dev mode: enter any email/password, or configure Supabase in .env
            </Text>
          ) : null}

          <View style={styles.form}>
            <Text style={styles.label}>{t("login_email_label")}</Text>
            <View style={styles.inputWrapper}>
              <MaterialCommunityIcons
                name="email-outline"
                size={20}
                color="#94A3B8"
              />
              <TextInput
                placeholder={t("login_email_placeholder")}
                style={styles.input}
                placeholderTextColor="#94A3B8"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                textContentType="emailAddress"
              />
            </View>

            <Text style={styles.label}>{t("login_password_label")}</Text>
            <View style={styles.inputWrapper}>
              <MaterialCommunityIcons
                name="lock-outline"
                size={20}
                color="#94A3B8"
              />
              <TextInput
                placeholder={t("login_password_placeholder")}
                secureTextEntry={!showPassword}
                style={styles.input}
                placeholderTextColor="#94A3B8"
                value={password}
                onChangeText={setPassword}
                textContentType="password"
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <MaterialCommunityIcons
                  name={showPassword ? "eye-outline" : "eye-off-outline"}
                  size={20}
                  color="#94A3B8"
                />
              </TouchableOpacity>
            </View>

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <TouchableOpacity
              style={[styles.loginBtn, isLoading && styles.btnDisabled]}
              onPress={handleLogin}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.loginBtnText}>{t("login_btn")}</Text>
              )}
            </TouchableOpacity>

            <View style={styles.divider}>
              <View style={styles.line} />
              <Text style={styles.orText}>{t("login_or")}</Text>
              <View style={styles.line} />
            </View>

            <TouchableOpacity
              style={styles.signUpBtn}
              onPress={() => router.push("/(auth)/signup")}
            >
              <Text style={styles.signUpText}>{t("login_signup_btn")}</Text>
              <MaterialCommunityIcons
                name="account-plus-outline"
                size={22}
                color="white"
              />
            </TouchableOpacity>
          </View>

          <Text style={styles.footer}>{t("login_footer")}</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F0F9FF" },
  langRow: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "flex-end",
    marginBottom: 4,
  },
  scrollContent: {
    alignItems: "center",
    paddingHorizontal: 35,
    paddingVertical: 40,
  },
  brandTitle: {
    fontSize: 34,
    fontWeight: "800",
    color: "#1E293B",
    marginBottom: 25,
  },
  logoBox: {
    width: 100,
    height: 100,
    backgroundColor: "white",
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },
  logoImage: {
    width: 80,
    height: 80,
  },
  tagline: {
    textAlign: "center",
    color: "#64748B",
    marginTop: 25,
    lineHeight: 22,
    fontSize: 16,
  },
  devHint: {
    marginTop: 12,
    textAlign: "center",
    color: "#94A3B8",
    fontSize: 12,
    lineHeight: 18,
  },
  configError: {
    marginTop: 12,
    textAlign: "center",
    color: "#DC2626",
    fontSize: 13,
    lineHeight: 20,
    paddingHorizontal: 8,
  },
  form: { width: "100%", marginTop: 20 },
  label: {
    fontSize: 14,
    fontWeight: "700",
    color: "#475569",
    marginBottom: 10,
    marginTop: 15,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    borderRadius: 15,
    paddingHorizontal: 15,
    height: 58,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 12,
  },
  input: { flex: 1, color: "#1E293B", fontSize: 16 },
  errorText: {
    color: "#DC2626",
    marginTop: 12,
    fontSize: 14,
    textAlign: "center",
  },
  forgotText: {
    color: "#29B6F6",
    textAlign: "right",
    marginTop: 12,
    fontWeight: "700",
  },
  loginBtn: {
    backgroundColor: "#29B6F6",
    height: 58,
    borderRadius: 15,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 30,
    elevation: 2,
  },
  btnDisabled: { opacity: 0.7 },
  loginBtnText: { color: "white", fontSize: 18, fontWeight: "bold" },
  divider: { flexDirection: "row", alignItems: "center", marginVertical: 25 },
  line: { flex: 1, height: 1.5, backgroundColor: "#E2E8F0" },
  orText: { marginHorizontal: 12, color: "#94A3B8", fontWeight: "800" },
  signUpBtn: {
    backgroundColor: "#29B6F6",
    height: 58,
    borderRadius: 15,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  signUpText: { color: "white", fontSize: 18, fontWeight: "bold" },
  footer: {
    marginTop: 40,
    color: "#94A3B8",
    fontSize: 11,
    letterSpacing: 2,
    fontWeight: "600",
  },
});
