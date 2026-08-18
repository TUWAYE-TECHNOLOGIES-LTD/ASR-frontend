import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useLang, Lang } from "../contexts/LanguageContext";

const LANGUAGES: { code: Lang; label: string; flag: string; a11yLabel: string }[] = [
  { code: "EN", label: "EN", flag: "🇺🇬", a11yLabel: "Switch to English" },
  { code: "LG", label: "LUG", flag: "🇺🇬", a11yLabel: "Switch to Luganda" },
  { code: "SW", label: "SW", flag: "🌍", a11yLabel: "Switch to East African Kiswahili" },
];

interface LanguageToggleProps {
  style?: object;
}

export function LanguageToggle({ style }: LanguageToggleProps) {
  const { lang, setLang } = useLang();

  return (
    <View style={[styles.container, style]}>
      {LANGUAGES.map((item, index) => {
        const isActive = lang === item.code;
        return (
          <TouchableOpacity
            key={item.code}
            onPress={() => setLang(item.code)}
            style={[
              styles.btn,
              isActive && styles.btnActive,
              index === 0 && styles.btnFirst,
              index === LANGUAGES.length - 1 && styles.btnLast,
            ]}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={item.a11yLabel}
            accessibilityState={{ selected: isActive }}
          >
            <Text style={[styles.label, isActive && styles.labelActive]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    backgroundColor: "#F1F5F9",
    borderRadius: 10,
    padding: 3,
    borderWidth: 0.8,
    borderColor: "#E2E8F0",
  },
  btn: {
    paddingVertical: 5,
    paddingHorizontal: 9,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
    minWidth: 34,
  },
  btnFirst: {
    borderTopLeftRadius: 7,
    borderBottomLeftRadius: 7,
  },
  btnLast: {
    borderTopRightRadius: 7,
    borderBottomRightRadius: 7,
  },
  btnActive: {
    backgroundColor: "white",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 1,
  },
  label: {
    fontSize: 9,
    fontWeight: "700",
    color: "#94A3B8",
    letterSpacing: 0.3,
  },
  labelActive: {
    color: "#0EA5E9",
  },
});
