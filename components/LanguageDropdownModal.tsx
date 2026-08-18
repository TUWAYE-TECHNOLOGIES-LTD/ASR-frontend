import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useLang } from "../contexts/LanguageContext";

export const LANGUAGES = [
  { code: "EN", name: "English", native: "English", icon: "earth" },
  { code: "LG", name: "Luganda", native: "Oluganda", icon: "map-marker-radius" },
  { code: "SW", name: "East African Kiswahili", native: "Kiswahili", icon: "earth-box" },
  { code: "NK", name: "Runyankole", native: "Orunyankore", icon: "tree", disabled: true },
  { code: "ACH", name: "Acholi / Luo", native: "Lwo", icon: "shield-star", disabled: true },
];

export function LanguageDropdownModal() {
  const { lang, setLang } = useLang();
  const [modalVisible, setModalVisible] = useState(false);

  const currentLangObj = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];

  return (
    <>
      {/* Trigger Button */}
      <TouchableOpacity
        style={styles.langSelectorBtn}
        onPress={() => setModalVisible(true)}
        activeOpacity={0.8}
        accessibilityLabel="Select language"
        accessibilityRole="button"
      >
        <Ionicons name="globe-outline" size={16} color="#0284C7" />
        <Text style={styles.langSelectorText}>{currentLangObj.code}</Text>
        <Ionicons name="chevron-down" size={14} color="#64748B" />
      </TouchableOpacity>

      {/* Modal */}
      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setModalVisible(false)}
        >
          <View
            style={styles.modalContent}
            onStartShouldSetResponder={() => true}
          >
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Ionicons name="language-outline" size={22} color="#0284C7" />
                <Text style={styles.modalTitle}>Select Language</Text>
              </View>
              <TouchableOpacity onPress={() => setModalVisible(false)} hitSlop={10}>
                <Ionicons name="close" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSubtitle}>
              Choose your preferred language for speech exercises & AI feedback:
            </Text>

            {/* Language Options List */}
            <View style={styles.langList}>
              {LANGUAGES.map((item) => {
                const isSelected = lang === item.code;
                return (
                  <TouchableOpacity
                    key={item.code}
                    disabled={item.disabled}
                    style={[
                      styles.langOptionCard,
                      isSelected && styles.langOptionSelected,
                      item.disabled && styles.langOptionDisabled,
                    ]}
                    onPress={() => {
                      if (!item.disabled) {
                        setLang(item.code as any);
                        setModalVisible(false);
                      }
                    }}
                  >
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 12, flex: 1 }}>
                      <MaterialCommunityIcons
                        name={item.icon as any}
                        size={22}
                        color={isSelected ? "#0284C7" : item.disabled ? "#94A3B8" : "#475569"}
                      />
                      <View>
                        <Text
                          style={[
                            styles.langOptionName,
                            isSelected && styles.langOptionNameSelected,
                          ]}
                        >
                          {item.name}
                        </Text>
                        <Text style={styles.langOptionNative}>{item.native}</Text>
                      </View>
                    </View>

                    {item.disabled ? (
                      <View style={styles.comingSoonBadge}>
                        <Text style={styles.comingSoonText}>SOON</Text>
                      </View>
                    ) : isSelected ? (
                      <Ionicons name="checkmark-circle" size={22} color="#0284C7" />
                    ) : (
                      <View style={styles.radioOutline} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  langSelectorBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F0F9FF",
    borderWidth: 1,
    borderColor: "#BAE6FD",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    gap: 6,
  },
  langSelectorText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#0369A1",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.4)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 20,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0F172A",
  },
  modalSubtitle: {
    fontSize: 13,
    color: "#64748B",
    marginBottom: 16,
    lineHeight: 18,
  },
  langList: {
    gap: 10,
  },
  langOptionCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    padding: 14,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
  },
  langOptionSelected: {
    backgroundColor: "#F0F9FF",
    borderColor: "#0284C7",
  },
  langOptionDisabled: {
    opacity: 0.6,
    backgroundColor: "#F1F5F9",
  },
  langOptionName: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1E293B",
  },
  langOptionNameSelected: {
    color: "#0284C7",
  },
  langOptionNative: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 1,
  },
  radioOutline: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#CBD5E1",
  },
  comingSoonBadge: {
    backgroundColor: "#E2E8F0",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  comingSoonText: {
    fontSize: 9,
    fontWeight: "800",
    color: "#64748B",
  },
});
