import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getSupabase } from "../../lib/supabase";
import { saveProfile, alertSaveResult } from "../../utils/profile";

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

  // Sync state with routing parameters when they change (e.g. editing different fields)
  useEffect(() => {
    setValue(initialValue || "");
    setShowPassword(false);
  }, [initialValue, field]);

  const handleSave = useCallback(async () => {
    if (!value.trim()) {
      Alert.alert("Error", `${label} cannot be empty`);
      return;
    }

    setIsSaving(true);
    try {
      const supabase = getSupabase();
      
      if (field === "password") {
        if (value.length < 6) {
          Alert.alert("Error", "Password must be at least 6 characters long");
          setIsSaving(false);
          return;
        }
        if (supabase) {
          const { error } = await supabase.auth.updateUser({ password: value });
          if (error) {
            Alert.alert("Error", error.message);
            setIsSaving(false);
            return;
          }
          Alert.alert("Success", "Password updated successfully.");
        } else {
          Alert.alert("Error", "Supabase is not configured.");
          setIsSaving(false);
          return;
        }
      } else if (field === "email") {
        if (supabase) {
          const { error } = await supabase.auth.updateUser({ email: value });
          if (error) {
            Alert.alert("Error", error.message);
            setIsSaving(false);
            return;
          }
          const result = await saveProfile({ email: value.trim().toLowerCase() });
          if (!result.localSaved) {
            Alert.alert("Error", "Failed to save email locally.");
            setIsSaving(false);
            return;
          }
          Alert.alert(
            "Verification Sent",
            "A verification link has been sent to your new email. Please verify it to update your email.",
          );
        } else {
          Alert.alert("Error", "Supabase is not configured.");
          setIsSaving(false);
          return;
        }
      } else {
        const result = await saveProfile({ [field!]: value.trim() });
        alertSaveResult(result, "Saved");
        if (!result.remoteSynced) {
          setIsSaving(false);
          return;
        }
      }
      router.push("/(therapist)/profile" as any);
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
        <TouchableOpacity onPress={() => router.push("/(therapist)/profile" as any)}>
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
  content: { padding: 20, width: '100%', maxWidth: 640, alignSelf: 'center' },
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
