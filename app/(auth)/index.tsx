import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import React, { useEffect, useState } from "react";
import {
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLang } from "../../contexts/LanguageContext";

import WelcomeRobot from "../../assets/images/welcome.png";
import { languageStore } from "../../store/language.store";

export default function WelcomeScreen() {
  const router = useRouter();
  const { lang, setLang, t } = useLang();
  const [language, setLanguageState] = useState<"en" | "lug">("en");

  useEffect(() => {
    // Subscribe to store changes
    const unsubscribe = languageStore.subscribe(
      (state) => state.language,
      (lang) => setLanguageState(lang),
    );

    // Set initial value
    setLanguageState(languageStore.getState().language);

    return unsubscribe;
  }, []);

  const handleSetLanguage = (lang: "en" | "lug") => {
    languageStore.getState().setLanguage(lang);
    setLanguageState(lang);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Header Section */}
        <View style={styles.headerSection}>
          <Text style={styles.brandName}>
            TUWAYE <Text style={styles.brandAccent}>AI</Text>
          </Text>
          <View style={styles.underline} />

          <View style={styles.languageToggle}>
            <TouchableOpacity
              onPress={() => setLang("EN")}
              style={[styles.langBtn, lang === "EN" && styles.langBtnActive]}
            >
              <Text style={[styles.langText, lang === "EN" && styles.langTextActive]}>
              onPress={() => handleSetLanguage("en")}
              style={[
                styles.langBtn,
                language === "en" && styles.langBtnActive,
              ]}
            >
              <Text
                style={[
                  styles.langText,
                  language === "en" && styles.langTextActive,
                ]}
              >
                ENGLISH
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setLang("LG")}
              style={[styles.langBtn, lang === "LG" && styles.langBtnActive]}
            >
              <Text style={[styles.langText, lang === "LG" && styles.langTextActive]}>
              onPress={() => handleSetLanguage("lug")}
              style={[
                styles.langBtn,
                language === "lug" && styles.langBtnActive,
              ]}
            >
              <Text
                style={[
                  styles.langText,
                  language === "lug" && styles.langTextActive,
                ]}
              >
                LUGANDA
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 2. Hero Visual Card */}
        <View style={styles.heroContainer}>
          <View style={styles.imageCard}>
            <Image
              source={WelcomeRobot}
              style={styles.heroImage}
              resizeMode="contain"
            />
            <View style={styles.floatingBadge}>
              <MaterialCommunityIcons name="robot" size={18} color="#0EA5E9" />
              <Text style={styles.badgeText}>{t("welcome_badge")}</Text>
            </View>
          </View>
        </View>

        {/* 3. Feature Highlights */}
        <View style={styles.featuresGrid}>
          <View style={styles.featureItem}>
            <View style={[styles.featIcon, { backgroundColor: "#E0F2FE" }]}>
              <MaterialCommunityIcons
                name="microphone"
                size={24}
                color="#0EA5E9"
              />
            </View>
            <Text style={styles.featLabel}>{t("welcome_voice")}</Text>
          </View>
          <View style={styles.featureItem}>
            <View style={[styles.featIcon, { backgroundColor: "#F0FDF4" }]}>
              <MaterialCommunityIcons name="chart-line" size={24} color="#22C55E" />
            </View>
            <Text style={styles.featLabel}>{t("welcome_progress")}</Text>
          </View>
          <View style={styles.featureItem}>
            <View style={[styles.featIcon, { backgroundColor: "#FEF2F2" }]}>
              <MaterialCommunityIcons name="shield-check" size={24} color="#EF4444" />
            </View>
            <Text style={styles.featLabel}>{t("welcome_safe")}</Text>
          </View>
        </View>

        {/* 4. Footer CTA */}
        <View style={styles.footer}>
          <View style={styles.textWrapper}>
            <Text style={styles.missionText}>{t("welcome_mission")}</Text>
            <Text style={styles.subText}>{t("welcome_sub")}</Text>
          </View>
          <TouchableOpacity
            style={styles.getStartedBtn}
            onPress={() => router.push("/(auth)/login")}
            activeOpacity={0.8}
          >
            <Text style={styles.btnText}>{t("welcome_get_started")}</Text>
            <MaterialCommunityIcons name="chevron-right" size={28} color="white" />
          </TouchableOpacity>
          <Text style={styles.trustMarks}>{t("welcome_trust")}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ... styles remain the same as your provided code
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  scrollContent: { paddingHorizontal: 25, paddingBottom: 40 },
  headerSection: { alignItems: "center", marginTop: 30, marginBottom: 20 },
  brandName: {
    fontSize: 48,
    fontWeight: "900",
    color: "#0F172A",
    letterSpacing: -2,
    lineHeight: 52,
  },
  brandAccent: { color: "#0EA5E9" },
  underline: {
    height: 6,
    width: 60,
    backgroundColor: "#0EA5E9",
    borderRadius: 3,
    marginTop: 4,
  },
  languageToggle: {
    flexDirection: "row",
    backgroundColor: "#F1F5F9",
    padding: 5,
    borderRadius: 15,
    marginTop: 25,
    width: 240,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  langBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 12,
  },
  langBtnActive: {
    backgroundColor: "white",
    elevation: 3,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  langText: {
    color: "#94A3B8",
    fontWeight: "800",
    fontSize: 13,
    letterSpacing: 0.5,
  },
  langTextActive: { color: "#0EA5E9" },
  heroContainer: { marginVertical: 30 },
  imageCard: {
    width: "100%",
    height: 280,
    borderRadius: 35,
    backgroundColor: "white",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "#F1F5F9",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.08,
        shadowRadius: 24,
      },
      android: { elevation: 10 },
    }),
  },
  heroImage: { width: "80%", height: "80%" },
  floatingBadge: {
    position: "absolute",
    top: 20,
    left: 20,
    backgroundColor: "rgba(255,255,255,0.9)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: "#E0F2FE",
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#0F172A",
    textTransform: "uppercase",
  },
  featuresGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 40,
  },
  featureItem: { alignItems: "center", flex: 1 },
  featIcon: {
    width: 50,
    height: 50,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  featLabel: { fontSize: 12, fontWeight: "700", color: "#64748B" },
  footer: { marginTop: "auto" },
  textWrapper: { alignItems: "center", marginBottom: 25 },
  missionText: {
    fontSize: 24,
    color: "#0F172A",
    fontWeight: "900",
    textAlign: "center",
  },
  subText: {
    fontSize: 15,
    color: "#64748B",
    marginTop: 10,
    textAlign: "center",
    paddingHorizontal: 20,
  },
  getStartedBtn: {
    backgroundColor: "#0EA5E9",
    height: 75,
    borderRadius: 22,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
    elevation: 6,
    shadowColor: "#0EA5E9",
    shadowOpacity: 0.3,
    shadowRadius: 15,
  },
  btnText: { color: "white", fontSize: 22, fontWeight: "800" },
  trustMarks: {
    fontSize: 11,
    color: "#94A3B8",
    fontWeight: "700",
    textAlign: "center",
    marginTop: 25,
    letterSpacing: 1.2,
  },
});
