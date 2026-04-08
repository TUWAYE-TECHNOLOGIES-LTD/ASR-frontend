import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter, useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getProfile, saveProfile, UserProfile } from "../../../utils/profile";

export default function EditDetailsScreen() {
  const router = useRouter();
  const { field, initialValue, label } = useLocalSearchParams<{
    field: string;
    initialValue: string;
    label: string;
  }>();
  const [value, setValue] = useState(initialValue || "");
  const [showPassword, setShowPassword] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const isPassword = field === "password";

  const handleSave = useCallback(async () => {
    if (!value.trim()) {
      Alert.alert("Error", `${label} cannot be empty`);
      return;
    }

    setIsSaving(true);
    try {
      const profile = await getProfile();
      if (profile) {
        const updated = { ...profile, [field!]: value };
        await saveProfile(updated);
        router.push("/(app)/profile" as any);
      }
    } catch (error) {
      console.error("Error saving profile:", error);
      Alert.alert("Error", "Failed to save changes. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }, [value, field, label, router]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push("/(app)/profile" as any)}>
          <MaterialCommunityIcons name="close" size={26} color="#64748B" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Edit {label}</Text>
        <TouchableOpacity onPress={handleSave} disabled={isSaving}>
          <Text style={[styles.saveText, isSaving && styles.saveTextDisabled]}>
            {isSaving ? "Saving..." : "Done"}
          </Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.content}
      >
        <Text style={styles.label}>New {label}</Text>
        <View style={styles.inputBox}>
          <TextInput
            style={styles.input}
            value={value}
            onChangeText={setValue}
            secureTextEntry={isPassword && !showPassword}
            autoFocus
            keyboardType={field?.includes("phone") ? "phone-pad" : "default"}
            editable={!isSaving}
          />
          {isPassword && (
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
              <MaterialCommunityIcons
                name={showPassword ? "eye-off" : "eye"}
                size={22}
                color="#94A3B8"
              />
            </TouchableOpacity>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "white" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 15,
    height: 60,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  headerTitle: { fontSize: 17, fontWeight: "700" },
  saveText: { color: "#29B6F6", fontWeight: "700", fontSize: 16 },
  saveTextDisabled: { opacity: 0.5 },
  content: { padding: 20 },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#64748B",
    marginBottom: 10,
  },
  inputBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    paddingHorizontal: 15,
    height: 55,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  input: { flex: 1, fontSize: 16, color: "#1E293B" },
});
