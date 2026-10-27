import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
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
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { assignTaskToPatient } from "../../utils/therapist";

export default function AssignTaskScreen() {
  const router = useRouter();
  const { patientId } = useLocalSearchParams<{ patientId: string }>();

  const [taskType, setTaskType] = useState<"music" | "exercise">("exercise");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAssign = async () => {
    if (!reference.trim()) {
      Alert.alert("Missing Info", "Please enter a task reference or title.");
      return;
    }

    setLoading(true);
    const success = await assignTaskToPatient(patientId, taskType, reference, notes);
    setLoading(false);

    if (success) {
      Alert.alert("Success", "Task assigned to patient successfully.", [
        { text: "OK", onPress: () => router.back() }
      ]);
    } else {
      Alert.alert("Error", "Failed to assign task. Please try again.");
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <MaterialCommunityIcons name="chevron-left" size={32} color="#1E293B" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Assign New Task</Text>
        <View style={{ width: 32 }} />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          
          <Text style={styles.label}>Task Type</Text>
          <View style={styles.typeRow}>
            <TouchableOpacity
              style={[styles.typeBtn, taskType === "exercise" && styles.typeBtnActive]}
              onPress={() => setTaskType("exercise")}
            >
              <MaterialCommunityIcons name="microphone-outline" size={24} color={taskType === "exercise" ? "white" : "#64748B"} />
              <Text style={[styles.typeBtnText, taskType === "exercise" && styles.typeBtnTextActive]}>Speech Exercise</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.typeBtn, taskType === "music" && styles.typeBtnActive]}
              onPress={() => setTaskType("music")}
            >
              <MaterialCommunityIcons name="music-note" size={24} color={taskType === "music" ? "white" : "#64748B"} />
              <Text style={[styles.typeBtnText, taskType === "music" && styles.typeBtnTextActive]}>Music Therapy</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>Reference / Content Name</Text>
          <View style={styles.inputWrapper}>
            <MaterialCommunityIcons name="format-title" size={20} color="#94A3B8" />
            <TextInput
              placeholder={taskType === "music" ? "e.g. Relaxing Rain Sounds" : "e.g. Sentences - Level 2"}
              style={styles.input}
              placeholderTextColor="#94A3B8"
              value={reference}
              onChangeText={setReference}
            />
          </View>

          <Text style={styles.label}>Instructions / Notes (Optional)</Text>
          <View style={[styles.inputWrapper, { height: 100, alignItems: "flex-start", paddingTop: 15 }]}>
            <MaterialCommunityIcons name="text" size={20} color="#94A3B8" style={{ marginTop: 2 }} />
            <TextInput
              placeholder="e.g. Practice this twice a day..."
              style={[styles.input, { height: 70, textAlignVertical: "top" }]}
              placeholderTextColor="#94A3B8"
              value={notes}
              onChangeText={setNotes}
              multiline
            />
          </View>

          <TouchableOpacity style={[styles.submitBtn, loading && styles.btnDisabled]} onPress={handleAssign} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>Assign Task</Text>}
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
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  headerTitle: { fontSize: 18, fontWeight: "700", color: "#1E293B" },
  backBtn: { padding: 4 },
  scrollContent: { paddingHorizontal: 24, paddingBottom: 40, paddingTop: 20, width: '100%', maxWidth: 800, alignSelf: 'center' },
  label: { fontSize: 14, fontWeight: "700", color: "#475569", marginBottom: 10, marginTop: 20 },
  typeRow: { flexDirection: "row", gap: 12 },
  typeBtn: {
    flex: 1,
    height: 100,
    backgroundColor: "white",
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "transparent",
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 5,
  },
  typeBtnActive: { backgroundColor: "#29B6F6", borderColor: "#0284C7" },
  typeBtnText: { marginTop: 8, fontSize: 13, fontWeight: "600", color: "#64748B" },
  typeBtnTextActive: { color: "white" },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 58,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 12,
  },
  input: { flex: 1, color: "#1E293B", fontSize: 16 },
  submitBtn: {
    backgroundColor: "#29B6F6",
    height: 58,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 40,
    elevation: 2,
  },
  btnDisabled: { opacity: 0.7 },
  submitBtnText: { color: "white", fontSize: 18, fontWeight: "bold" },
});
