import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function SessionReviewScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push("/(app)/therapy" as any)}>
          <MaterialCommunityIcons name="chevron-left" size={28} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Session Review</Text>
        <MaterialCommunityIcons
          name="share-variant"
          size={24}
          color="#94A3B8"
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Session Info Card */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <MaterialCommunityIcons name="calendar" size={20} color="#4CAF50" />
            <Text style={styles.infoLabel}>Date:</Text>
            <Text style={styles.infoValue}>Dec 25, 2023</Text>
          </View>
          <View style={styles.infoRow}>
            <MaterialCommunityIcons
              name="clock-outline"
              size={20}
              color="#4CAF50"
            />
            <Text style={styles.infoLabel}>Time:</Text>
            <Text style={styles.infoValue}>2:00 PM - 3:00 PM</Text>
          </View>
          <View style={styles.infoRow}>
            <MaterialCommunityIcons
              name="timer-outline"
              size={20}
              color="#4CAF50"
            />
            <Text style={styles.infoLabel}>Duration:</Text>
            <Text style={styles.infoValue}>60 minutes</Text>
          </View>
        </View>

        {/* Session Topic */}
        <Text style={styles.sectionTitle}>Session Topic</Text>
        <View style={styles.card}>
          <Text style={styles.topicText}>Session Topic 1</Text>
          <Text style={styles.topicDescription}>
            Focused on pronunciation and articulation exercises for improved
            speech clarity.
          </Text>
        </View>

        {/* Performance Score */}
        <Text style={styles.sectionTitle}>Performance Score</Text>
        <View style={styles.scoreCard}>
          <View style={styles.scoreCircle}>
            <Text style={styles.scoreNumber}>85</Text>
            <Text style={styles.scorePercent}>%</Text>
          </View>
          <View style={styles.scoreDetails}>
            <View style={styles.scoreItem}>
              <MaterialCommunityIcons
                name="check-circle"
                size={18}
                color="#4CAF50"
              />
              <Text style={styles.scoreLabel}>Accuracy: 90%</Text>
            </View>
            <View style={styles.scoreItem}>
              <MaterialCommunityIcons
                name="speedometer"
                size={18}
                color="#29B6F6"
              />
              <Text style={styles.scoreLabel}>Fluency: 80%</Text>
            </View>
            <View style={styles.scoreItem}>
              <MaterialCommunityIcons
                name="volume-high"
                size={18}
                color="#FF9800"
              />
              <Text style={styles.scoreLabel}>Clarity: 85%</Text>
            </View>
          </View>
        </View>

        {/* Exercises Completed */}
        <Text style={styles.sectionTitle}>Exercises Completed</Text>
        <View style={styles.card}>
          <View style={styles.exerciseItem}>
            <MaterialCommunityIcons
              name="checkbox-marked-circle"
              size={24}
              color="#4CAF50"
            />
            <Text style={styles.exerciseText}>Sound Practice - /s/ sounds</Text>
          </View>
          <View style={styles.exerciseItem}>
            <MaterialCommunityIcons
              name="checkbox-marked-circle"
              size={24}
              color="#4CAF50"
            />
            <Text style={styles.exerciseText}>
              Word Practice - Common words
            </Text>
          </View>
          <View style={styles.exerciseItem}>
            <MaterialCommunityIcons
              name="checkbox-marked-circle"
              size={24}
              color="#4CAF50"
            />
            <Text style={styles.exerciseText}>
              Sentence Practice - Daily phrases
            </Text>
          </View>
        </View>

        {/* Therapist Notes */}
        <Text style={styles.sectionTitle}>Therapist Notes</Text>
        <View style={styles.card}>
          <Text style={styles.notesText}>
            Great progress this session! Patient showed significant improvement
            in articulation. Continue practicing /s/ sounds at home. Recommend
            10 minutes daily practice for best results.
          </Text>
        </View>

        {/* Next Steps */}
        <Text style={styles.sectionTitle}>Next Steps</Text>
        <View style={styles.card}>
          <View style={styles.nextStepItem}>
            <MaterialCommunityIcons
              name="numeric-1-circle"
              size={24}
              color="#29B6F6"
            />
            <Text style={styles.nextStepText}>Practice /s/ sounds daily</Text>
          </View>
          <View style={styles.nextStepItem}>
            <MaterialCommunityIcons
              name="numeric-2-circle"
              size={24}
              color="#29B6F6"
            />
            <Text style={styles.nextStepText}>Complete assigned exercises</Text>
          </View>
          <View style={styles.nextStepItem}>
            <MaterialCommunityIcons
              name="numeric-3-circle"
              size={24}
              color="#29B6F6"
            />
            <Text style={styles.nextStepText}>Schedule follow-up session</Text>
          </View>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  headerTitle: { fontSize: 20, fontWeight: "700", color: "#1E293B" },
  scrollContent: { paddingHorizontal: 20, paddingTop: 20 },
  infoCard: {
    backgroundColor: "white",
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    gap: 10,
  },
  infoLabel: { fontSize: 14, fontWeight: "600", color: "#64748B" },
  infoValue: { fontSize: 14, fontWeight: "700", color: "#1E293B" },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1E293B",
    marginBottom: 12,
    marginTop: 10,
  },
  card: {
    backgroundColor: "white",
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  topicText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1E293B",
    marginBottom: 8,
  },
  topicDescription: { fontSize: 14, color: "#64748B", lineHeight: 20 },
  scoreCard: {
    backgroundColor: "white",
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    flexDirection: "row",
    alignItems: "center",
  },
  scoreCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#E8F5E9",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 20,
  },
  scoreNumber: { fontSize: 36, fontWeight: "800", color: "#4CAF50" },
  scorePercent: { fontSize: 18, fontWeight: "600", color: "#4CAF50" },
  scoreDetails: { flex: 1 },
  scoreItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    gap: 8,
  },
  scoreLabel: { fontSize: 14, fontWeight: "600", color: "#1E293B" },
  exerciseItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    gap: 12,
  },
  exerciseText: { fontSize: 15, fontWeight: "600", color: "#1E293B", flex: 1 },
  notesText: { fontSize: 14, color: "#64748B", lineHeight: 22 },
  nextStepItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    gap: 12,
  },
  nextStepText: { fontSize: 15, fontWeight: "600", color: "#1E293B", flex: 1 },
});
