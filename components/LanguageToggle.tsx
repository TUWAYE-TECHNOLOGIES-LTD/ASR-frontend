import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useLang } from "../contexts/LanguageContext";

interface LanguageToggleProps {
  style?: any;
}

export function LanguageToggle({ style }: LanguageToggleProps) {
  const { lang, setLang } = useLang();

  const handleSetLanguage = (newLang: "EN" | "LG") => {
    setLang(newLang);
  };

  return (
    <View style={[styles.languageToggle, style]}>
      <TouchableOpacity
        onPress={() => handleSetLanguage("EN")}
        style={[styles.langBtn, lang === "EN" && styles.langBtnActive]}
      >
        <Text
          style={[styles.langText, lang === "EN" && styles.langTextActive]}
        >
          EN
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        onPress={() => handleSetLanguage("LG")}
        style={[styles.langBtn, lang === "LG" && styles.langBtnActive]}
      >
        <Text
          style={[styles.langText, lang === "LG" && styles.langTextActive]}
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
    boxShadow: "0px 2px 4px rgba(0, 0, 0, 0.05)",
  },
  langText: {
    color: "#94A3B8",
    fontWeight: "700",
    fontSize: 9,
    letterSpacing: 0.2,
  },
  langTextActive: { color: "#0EA5E9" },
});
