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
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLang } from "../../contexts/LanguageContext";

export default function LoginScreen() {
  const router = useRouter();
  const { t } = useLang();
  const [showPassword, setShowPassword] = useState(false);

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
          <Text style={styles.brandTitle}>TUWAYE AI</Text>

          <View style={styles.logoBox}>
            <Image
              source={require("../../assets/images/tuwayelogo.png")}
              style={styles.logoImage}
              resizeMode="contain"
            />
          </View>

          <Text style={styles.tagline}>{t("login_tagline")}</Text>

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
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <MaterialCommunityIcons
                  name={showPassword ? "eye-outline" : "eye-off-outline"}
                  size={20}
                  color="#94A3B8"
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity>
              <Text style={styles.forgotText}>{t("login_forgot")}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.loginBtn}
              onPress={() => router.replace("/(app)/home" as any)}
            >
              <Text style={styles.loginBtnText}>{t("login_btn")}</Text>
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
