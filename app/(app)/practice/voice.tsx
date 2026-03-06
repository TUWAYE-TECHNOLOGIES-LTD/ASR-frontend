import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import RecordButton from "../../../components/audio/RecordButton";
import ScreenWrapper from "../../../components/layout/ScreenWrapper";
import Button from "../../../components/ui/Button";
import { colors } from "../../../constants/colors";
import { spacing } from "../../../constants/spacing";
import { typography } from "../../../constants/typography";
import { useAudioRecorder } from "../../../hooks/useAudioRecorder";

export default function VoiceRecordingScreen() {
  const router = useRouter();
  const { isRecording, startRecording, stopRecording } = useAudioRecorder();
  const [recordings, setRecordings] = useState<
    Array<{ id: number; duration: string; date: string }>
  >([]);

  const onToggleRecording = useCallback(async () => {
    if (isRecording) {
      await stopRecording();
      const newRecording = {
        id: Date.now(),
        duration: "0:15",
        date: new Date().toLocaleString(),
      };
      setRecordings([newRecording, ...recordings]);
      return;
    }

    await startRecording();
  }, [isRecording, startRecording, stopRecording, recordings]);

  const deleteRecording = (id: number) => {
    setRecordings(recordings.filter((r) => r.id !== id));
  };

  return (
    <ScreenWrapper style={styles.screen}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.push("/(app)/exercise" as any)}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={10}
          style={styles.headerIconButton}
        >
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Voice Recording</Text>
        <View style={styles.headerRightSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.instructionCard}>
          <Text style={styles.instructionTitle}>Record Your Voice</Text>
          <Text style={styles.instructionText}>
            Practice speaking freely and listen back to analyze your speech
            patterns.
          </Text>
        </View>

        <View style={styles.recordingSection}>
          <RecordButton
            isRecording={isRecording}
            onPress={onToggleRecording}
            style={styles.recordButton}
          />
          <Text style={styles.recordHint}>
            {isRecording
              ? "Recording in progress..."
              : "Tap to start recording"}
          </Text>
        </View>

        <View style={styles.recordingsCard}>
          <Text style={styles.recordingsTitle}>Your Recordings</Text>
          {recordings.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="mic-outline" size={48} color="#CBD5E1" />
              <Text style={styles.emptyText}>No recordings yet</Text>
              <Text style={styles.emptySubtext}>
                Tap the button above to start
              </Text>
            </View>
          ) : (
            recordings.map((recording) => (
              <View key={recording.id} style={styles.recordingItem}>
                <View style={styles.recordingIconBox}>
                  <Ionicons
                    name="musical-note"
                    size={24}
                    color={colors.primary}
                  />
                </View>
                <View style={styles.recordingInfo}>
                  <Text style={styles.recordingDuration}>
                    {recording.duration}
                  </Text>
                  <Text style={styles.recordingDate}>{recording.date}</Text>
                </View>
                <TouchableOpacity style={styles.playButton} onPress={() => {}}>
                  <Ionicons name="play" size={20} color={colors.primary} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => deleteRecording(recording.id)}
                >
                  <Ionicons name="trash-outline" size={20} color="#EF4444" />
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>

        <Button
          title="Analyze Recordings"
          onPress={() => router.push("/(app)/feedback" as any)}
          style={styles.analyzeButton}
          disabled={recordings.length === 0}
        />
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: "#EAF6FF",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  headerIconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.white,
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.semibold,
    color: colors.text,
  },
  headerRightSpacer: {
    width: 40,
    height: 40,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  instructionCard: {
    backgroundColor: "#FFFBEB",
    borderRadius: 16,
    padding: spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: "#F59E0B",
  },
  instructionTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  instructionText: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  recordingSection: {
    alignItems: "center",
    paddingVertical: spacing.xl,
  },
  recordButton: {
    width: 110,
    height: 110,
    borderRadius: 55,
  },
  recordHint: {
    marginTop: spacing.md,
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
  },
  recordingsCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.lg,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 2,
  },
  recordingsTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    color: colors.text,
    marginBottom: spacing.md,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: spacing.xl,
  },
  emptyText: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
  emptySubtext: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  recordingItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  recordingIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing.sm,
  },
  recordingInfo: {
    flex: 1,
  },
  recordingDuration: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    color: colors.text,
  },
  recordingDate: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  playButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing.xs,
  },
  deleteButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#FEF2F2",
    alignItems: "center",
    justifyContent: "center",
  },
  analyzeButton: {
    marginTop: spacing.sm,
  },
});
