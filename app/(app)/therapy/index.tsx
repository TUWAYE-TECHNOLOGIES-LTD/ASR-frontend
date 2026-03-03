import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export default function TherapyDashboard() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      {/* This 'contentContainerStyle' is what fixes that big empty space at the bottom */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Therapy Dashboard</Text>
        </View>

        <TouchableOpacity
          style={styles.mainButton}
          activeOpacity={0.7}
          onPress={() => router.push("/(app)/exercise")}
        >
          <MaterialCommunityIcons name="play" size={30} color="white" />
          <Text style={styles.mainButtonText}>Start Therapy</Text>
        </TouchableOpacity>

        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Your Therapy Journey</Text>

          <MenuCard icon="heart-pulse" title="My Progress" color="#4CAF50" />
          <MenuCard
            icon="clipboard-text-outline"
            title="Assigned Exercises"
            color="#009688"
          />
          <MenuCard icon="history" title="Past Sessions" color="#2196F3" />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function MenuCard({
  icon,
  title,
  color,
}: {
  icon: any;
  title: string;
  color: string;
}) {
  return (
    <TouchableOpacity style={styles.card}>
      <View style={[styles.iconCircle, { backgroundColor: color + "15" }]}>
        <MaterialCommunityIcons name={icon} size={24} color={color} />
      </View>
      <Text style={styles.cardText}>{title}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center", // Centers the dashboard in the middle of the phone screen
    paddingVertical: 40,
  },
  header: { alignItems: "center", marginBottom: 30 },
  title: { fontSize: 28, fontWeight: "bold", color: "#1E293B" },
  mainButton: {
    backgroundColor: "#29B6F6",
    flexDirection: "row",
    marginHorizontal: 25,
    padding: 20,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 40,
  },
  mainButtonText: {
    color: "white",
    fontSize: 20,
    fontWeight: "700",
    marginLeft: 10,
  },
  section: { paddingHorizontal: 25 },
  sectionHeader: {
    fontSize: 18,
    fontWeight: "600",
    color: "#64748B",
    marginBottom: 20,
  },
  card: {
    backgroundColor: "white",
    flexDirection: "row",
    alignItems: "center",
    padding: 18,
    borderRadius: 18,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  iconCircle: {
    width: 45,
    height: 45,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  cardText: { fontSize: 16, fontWeight: "600", color: "#334155" },
});
