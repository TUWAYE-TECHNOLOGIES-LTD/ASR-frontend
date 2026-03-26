import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLang } from "../../../contexts/LanguageContext";

export default function TherapyDashboard() {
  const router = useRouter();
  const { t } = useLang();

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <MaterialCommunityIcons name="chevron-left" size={28} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("therapy_header")}</Text>
        <MaterialCommunityIcons name="dots-grid" size={28} color="#94A3B8" />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Start Therapy Button */}
        <TouchableOpacity
          style={styles.startBtn}
          onPress={() => router.push("/(app)/exercise" as any)}
        >
          <MaterialCommunityIcons
            name="play-circle-outline"
            size={24}
            color="white"
          />
          <Text style={styles.startBtnText}>{t("therapy_start")}</Text>
        </TouchableOpacity>

        <Text style={styles.sectionTitle}>{t("therapy_journey")}</Text>

        {/* My Progress Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.iconBox, { backgroundColor: "#E8F5E9" }]}>
              <MaterialCommunityIcons name="pulse" size={24} color="#4CAF50" />
            </View>
            <Text style={styles.cardLabel}>{t("therapy_progress")}</Text>
            <MaterialCommunityIcons
              name="chart-line"
              size={40}
              color="#4CAF50"
              style={styles.miniChart}
            />
          </View>
          <View style={styles.progressContainer}>
            <View style={styles.progressBarBackground}>
              <View style={[styles.progressBarFill, { width: "75%" }]} />
            </View>
            <View style={styles.progressLabels}>
              <Text style={styles.progressPercent}>75%</Text>
              <Text style={styles.progressPercent}>20%</Text>
            </View>
          </View>
        </View>

        {/* Assigned Exercises Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.iconBox, { backgroundColor: "#E8F5E9" }]}>
              <MaterialCommunityIcons
                name="format-list-bulleted"
                size={24}
                color="#4CAF50"
              />
            </View>
            <Text style={styles.cardLabel}>{t("therapy_assigned")}</Text>
          </View>

          <View style={styles.exerciseItem}>
            {/* Fixed Icon Name Below */}
            <MaterialCommunityIcons
              name="checkbox-marked-circle-outline"
              size={24}
              color="#4CAF50"
            />
            <Text style={styles.exerciseText}>Assigned Exercises 1</Text>
            <MaterialCommunityIcons
              name="check-circle"
              size={20}
              color="#4CAF50"
            />
          </View>

          <View style={styles.exerciseItem}>
            {/* Fixed Icon Name Below */}
            <MaterialCommunityIcons
              name="checkbox-marked-circle-outline"
              size={24}
              color="#4CAF50"
            />
            <Text style={styles.exerciseText}>Assigned Exercises 2</Text>
            <MaterialCommunityIcons
              name="check-circle"
              size={20}
              color="#4CAF50"
            />
          </View>
        </View>

        {/* Past Sessions Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.iconBox, { backgroundColor: "#E8F5E9" }]}>
              <MaterialCommunityIcons
                name="history"
                size={24}
                color="#4CAF50"
              />
            </View>
            <Text style={styles.cardLabel}>{t("therapy_past")}</Text>
          </View>

          <View style={styles.sessionItem}>
            <View style={[styles.iconBox, { backgroundColor: "#E8F5E9" }]}>
              <MaterialCommunityIcons
                name="calendar-outline"
                size={20}
                color="#4CAF50"
              />
            </View>
            <View style={styles.sessionInfo}>
              <Text style={styles.sessionTopic}>Session Topic 1</Text>
              <Text style={styles.sessionDate}>Dec 25, 2023 | 2:00 PM</Text>
            </View>
            <TouchableOpacity
              style={styles.reviewBtn}
              onPress={() =>
                router.push("/(app)/therapy/session-review" as any)
              }
            >
              <Text style={styles.reviewText}>{t("therapy_review")}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.sessionItem}>
            <View style={[styles.iconBox, { backgroundColor: "#E8F5E9" }]}>
              <MaterialCommunityIcons name="calendar-outline" size={20} color="#4CAF50" />
            </View>
            <View style={styles.sessionInfo}>
              <Text style={styles.sessionTopic}>Session Topic 2</Text>
              <Text style={styles.sessionDate}>Dec 26, 2023 | 2:00 PM</Text>
            </View>
            <TouchableOpacity
              style={styles.reviewBtn}
              onPress={() => router.push("/(app)/therapy/session-review" as any)}
            >
              <Text style={styles.reviewText}>{t("therapy_review")}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity style={styles.fab}>
        <MaterialCommunityIcons name="phone-outline" size={30} color="white" />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#E3F2FD" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
  },
  headerTitle: { fontSize: 20, fontWeight: "700", color: "#1E293B" },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 100 },
  startBtn: {
    backgroundColor: "#29B6F6",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    padding: 18,
    borderRadius: 15,
    marginVertical: 10,
    elevation: 4,
  },
  startBtnText: {
    color: "white",
    fontSize: 22,
    fontWeight: "bold",
    marginLeft: 10,
  },
  sectionTitle: { fontSize: 20, fontWeight: "700", marginVertical: 20 },
  card: {
    backgroundColor: "white",
    borderRadius: 25,
    padding: 20,
    marginBottom: 20,
    elevation: 2,
  },
  cardHeader: { flexDirection: "row", alignItems: "center", marginBottom: 15 },
  iconBox: { padding: 10, borderRadius: 12, marginRight: 15 },
  cardLabel: { fontSize: 18, fontWeight: "700", flex: 1 },
  miniChart: { opacity: 0.6 },
  progressContainer: { marginTop: 10 },
  progressBarBackground: {
    height: 10,
    backgroundColor: "#F1F5F9",
    borderRadius: 5,
    overflow: "hidden",
  },
  progressBarFill: { height: "100%", backgroundColor: "#29B6F6" },
  progressLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 5,
  },
  progressPercent: { fontSize: 12, color: "#64748B" },
  exerciseItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  exerciseText: { flex: 1, marginLeft: 10, fontSize: 16, color: "#334155" },
  sessionItem: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 10,
  },
  sessionInfo: { flex: 1 },
  sessionTopic: { fontSize: 16, fontWeight: "600" },
  sessionDate: { fontSize: 12, color: "#94A3B8" },
  reviewBtn: {
    backgroundColor: "#29B6F6",
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 10,
  },
  reviewText: { color: "white", fontWeight: "bold" },
  fab: {
    position: "absolute",
    bottom: 30,
    right: 30,
    backgroundColor: "#F06292",
    width: 65,
    height: 65,
    borderRadius: 33,
    justifyContent: "center",
    alignItems: "center",
    elevation: 8,
  },
});
