import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Audio } from "expo-av";
import { getPatientDetails, getPatientRecordings, getPatientPracticeAttempts } from "../../../utils/therapist";
import type { PracticeAttempt } from '../../../types/practice-attempt.types';

export default function PatientViewScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [patient, setPatient] = useState<any>(null);
  const [recordings, setRecordings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [attempts, setAttempts] = useState<PracticeAttempt[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  // Audio Playback State
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);

  useFocusEffect(useCallback(() => {
    let active = true;
    async function loadData() {
      setLoading(true); setLoadError(null);
      try {
      const [details, recs, practice] = await Promise.all([
        getPatientDetails(id),
        getPatientRecordings(id),
        getPatientPracticeAttempts(id),
      ]);
      if (!active) return;
      setPatient(details);
      setRecordings(recs);
      setAttempts(practice);
      } catch { if (active) setLoadError('Patient history could not be refreshed. Please retry.'); }
      finally { if (active) setLoading(false); }
    }
    loadData();
    return () => { active = false; };
  }, [id,reload]));

  useEffect(() => {
    return sound
      ? () => {
          sound.unloadAsync();
        }
      : undefined;
  }, [sound]);

  const handlePlayPause = async (recording: any) => {
    if (playingId === recording.id && sound) {
      // Pause
      await sound.pauseAsync();
      setPlayingId(null);
      return;
    }

    // Stop current
    if (sound) {
      await sound.unloadAsync();
    }

    if (!recording.audio_url) {
      alert("Audio file not available.");
      return;
    }

    try {
      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: recording.audio_url },
        { shouldPlay: true }
      );
      setSound(newSound);
      setPlayingId(recording.id);

      newSound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          setPlayingId(null);
        }
      });
    } catch (error) {
      console.error("Error playing audio", error);
      alert("Failed to play recording.");
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <MaterialCommunityIcons name="chevron-left" size={32} color="#1E293B" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Patient Details</Text>
        <View style={{ width: 32 }} />
      </View>

      {loadError && <View style={{ padding: 20 }}><Text accessibilityRole="alert">{loadError}</Text>
        <TouchableOpacity onPress={() => setReload(n => n+1)}><Text>Retry</Text></TouchableOpacity></View>}
      {loading ? (
        <ActivityIndicator size="large" color="#29B6F6" style={{ marginTop: 40 }} />
      ) : loadError ? null : (
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          
          <View style={styles.profileCard}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{patient?.full_name?.charAt(0).toUpperCase() || "?"}</Text>
            </View>
            <Text style={styles.name}>{patient?.full_name || "Unknown Patient"}</Text>
            <Text style={styles.phone}>{patient?.phone || "No phone number"}</Text>
            
            <TouchableOpacity 
              style={styles.assignBtn}
              onPress={() => router.push(`/(therapist)/assign-task?patientId=${patient?.id}` as any)}
            >
              <MaterialCommunityIcons name="plus" size={20} color="white" />
              <Text style={styles.assignBtnText}>Assign New Task</Text>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" style={styles.assignBtn} onPress={()=>router.push({pathname:'/(therapist)/guided-learning',params:{patientId:id}})}>
              <Text style={styles.assignBtnText}>Guided practice and feedback</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Practice activity ({attempts.length})</Text>
            <Text>Synced activity only. Device-only pending work appears after synchronization.</Text>
          </View>
          {attempts.map(attempt => <View key={attempt.id} style={styles.recordingCard}>
            <Text>{attempt.reference} · {attempt.exercise}</Text>
            <Text>{new Date(attempt.createdAt).toLocaleString()} · {attempt.language}</Text>
            <Text>{attempt.measurement.kind === 'transcript_match' ? `${attempt.measurement.value ?? '—'}% experimental transcript match` : attempt.measurement.kind}</Text>
            <Text>{attempt.measurement.version} · Fluency not measured</Text>
          </View>)}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Speech Recordings ({recordings.length})</Text>
          </View>

          {recordings.length === 0 ? (
            <View style={styles.emptyState}>
              <MaterialCommunityIcons name="microphone-off" size={48} color="#CBD5E1" />
              <Text style={styles.emptyTitle}>No Recordings Yet</Text>
              <Text style={styles.emptySub}>This patient hasn&apos;t submitted any speech recordings.</Text>
            </View>
          ) : (
            recordings.map((rec) => (
              <View key={rec.id} style={styles.recordingCard}>
                <View style={styles.recordingHeader}>
                  <Text style={styles.recordingSource}>{rec.source === "assessment" ? "Assessment" : "Exercise"}</Text>
                  <Text style={styles.recordingDate}>
                    {new Date(rec.created_at).toLocaleDateString()}
                  </Text>
                </View>
                
                <Text style={styles.recordingText}>&quot;{rec.transcription || rec.reference_text || "Unrecognized text"}&quot;</Text>
                
                <View style={styles.recordingFooter}>
                  <Text style={styles.duration}>
                    {rec.duration_seconds ? `${Math.round(rec.duration_seconds)}s` : '--'}
                  </Text>
                  
                  <TouchableOpacity 
                    style={styles.playBtn}
                    onPress={() => handlePlayPause(rec)}
                  >
                    <MaterialCommunityIcons 
                      name={playingId === rec.id ? "pause" : "play"} 
                      size={24} 
                      color="#29B6F6" 
                    />
                    <Text style={styles.playBtnText}>
                      {playingId === rec.id ? "Pause" : "Listen"}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </ScrollView>
      )}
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
  scrollContent: { paddingHorizontal: 20, paddingBottom: 40, width: '100%', maxWidth: 900, alignSelf: 'center' },
  
  profileCard: {
    backgroundColor: "white",
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
    marginBottom: 30,
    marginTop: 10,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#E0F2FE",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  avatarText: { color: "#0284C7", fontSize: 24, fontWeight: "800" },
  name: { fontSize: 20, fontWeight: "800", color: "#1E293B", marginBottom: 4 },
  phone: { fontSize: 14, color: "#64748B", marginBottom: 20 },
  assignBtn: {
    flexDirection: "row",
    backgroundColor: "#29B6F6",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    gap: 8,
  },
  assignBtnText: { color: "white", fontSize: 15, fontWeight: "700" },

  sectionHeader: { marginBottom: 16, paddingHorizontal: 4 },
  sectionTitle: { fontSize: 18, fontWeight: "700", color: "#334155" },
  
  recordingCard: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  recordingHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  recordingSource: {
    fontSize: 12,
    fontWeight: "800",
    color: "#0369a1",
    backgroundColor: "#e0f2fe",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    textTransform: "uppercase",
  },
  recordingDate: { fontSize: 12, color: "#94A3B8", fontWeight: "600" },
  recordingText: {
    fontSize: 16,
    color: "#1E293B",
    fontWeight: "500",
    fontStyle: "italic",
    marginBottom: 16,
  },
  recordingFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
    paddingTop: 12,
  },
  duration: { fontSize: 13, color: "#64748B", fontWeight: "600" },
  playBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F0F9FF",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  playBtnText: { color: "#29B6F6", fontSize: 14, fontWeight: "700" },
  
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 50,
    backgroundColor: "white",
    borderRadius: 20,
  },
  emptyTitle: { fontSize: 18, fontWeight: "700", color: "#475569", marginTop: 16, marginBottom: 8 },
  emptySub: { fontSize: 14, color: "#94A3B8", textAlign: "center", paddingHorizontal: 20 },
});
