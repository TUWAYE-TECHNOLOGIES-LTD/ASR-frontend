import React, { useEffect, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { languageStore } from "../store/language.store";

interface LanguageToggleProps {
  style?: any;
}

export function LanguageToggle({ style }: LanguageToggleProps) {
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
    <View style={[styles.languageToggle, style]}>
      <TouchableOpacity
        onPress={() => handleSetLanguage("en")}
        style={[styles.langBtn, language === "en" && styles.langBtnActive]}
      >
        <Text
          style={[styles.langText, language === "en" && styles.langTextActive]}
        >
          EN
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        onPress={() => handleSetLanguage("lug")}
        style={[styles.langBtn, language === "lug" && styles.langBtnActive]}
      >
        <Text
          style={[styles.langText, language === "lug" && styles.langTextActive]}
        >
          LUG
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  languageToggle: {
    flexDirection: "row",
    backgroundColor: "#F1F5F9",
    padding: 3,
    borderRadius: 10,
    borderWidth: 0.8,
    borderColor: "#E2E8F0",
  },
  langBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    alignItems: "center",
    borderRadius: 8,
    minWidth: 28,
  },
  langBtnActive: {
    backgroundColor: "white",
    elevation: 1,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  langText: {
    color: "#94A3B8",
    fontWeight: "700",
    fontSize: 9,
    letterSpacing: 0.2,
  },
  langTextActive: { color: "#0EA5E9" },
});
