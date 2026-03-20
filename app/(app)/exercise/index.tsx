import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const CATEGORIES = [
  {
    icon: "dumbbell",
    label: "Mouth Exercises",
    description: "Strengthen your speech muscles",
    route: "/(app)/practice/mouth",
    color: "#3B82F6",
    bgColor: "#EFF6FF",
  },
  {
    icon: "volume-high",
    label: "Sound Practice",
    description: "Master individual sounds",
    route: "/(app)/practice/sound",
    color: "#8B5CF6",
    bgColor: "#F5F3FF",
  },
  {
    icon: "text",
    label: "Word Practice",
    description: "Build vocabulary skills",
    route: "/(app)/practice/word",
    color: "#EC4899",
    bgColor: "#FDF2F8",
  },
  {
    icon: "format-text",
    label: "Sentence Practice",
    description: "Practice complete phrases",
    route: "/(app)/practice/sentence",
    color: "#F59E0B",
    bgColor: "#FFFBEB",
  },
  {
    icon: "lungs",
    label: "Breathing Exercise",
    description: "Control your breath",
    route: "/(app)/practice/breathing",
    color: "#10B981",
    bgColor: "#F0FDF4",
  },
  {
    icon: "microphone-variant",
    label: "Voice Recording",
    description: "Record and analyze",
    route: "/(app)/practice/voice",
    color: "#06B6D4",
    bgColor: "#ECFEFF",
  },
];

export default function ExerciseScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push("/(app)/therapy" as any)}>
          <MaterialCommunityIcons
            name="chevron-left"
            size={28}
            color="#1E293B"
          />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Exercise Categories</Text>
        <MaterialCommunityIcons
          name="filter-variant"
          size={24}
          color="#94A3B8"
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.subtitle}>
          Select an exercise to begin your therapy session
        </Text>

        <View style={styles.grid}>
          {CATEGORIES.map((item) => (
            <TouchableOpacity
              key={item.label}
              style={styles.card}
              activeOpacity={0.7}
              onPress={() => router.push(item.route as any)}
            >
              <View style={[styles.iconBox, { backgroundColor: item.bgColor }]}>
                <MaterialCommunityIcons
                  name={item.icon as any}
                  size={36}
                  color={item.color}
                />
              </View>
              <Text style={styles.cardTitle}>{item.label}</Text>
              <Text style={styles.cardDescription}>{item.description}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Floating Emergency Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push("/(app)/therapy/guardian" as any)}
      >
        <MaterialCommunityIcons name="phone" size={28} color="#fff" />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  headerTitle: { fontSize: 20, fontWeight: "700", color: "#1E293B" },
  scrollContent: { padding: 20 },
  subtitle: {
    fontSize: 15,
    color: "#64748B",
    marginBottom: 25,
    lineHeight: 22,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  card: {
    width: "48%",
    backgroundColor: "white",
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    alignItems: "center",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
      },
      android: { elevation: 2 },
    }),
  },
  iconBox: {
    width: 70,
    height: 70,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1E293B",
    textAlign: "center",
    marginBottom: 4,
  },
  cardDescription: {
    fontSize: 12,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 16,
  },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 90,
    backgroundColor: "#EF4444",
    width: 64,
    height: 64,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#EF4444",
    shadowOpacity: 0.4,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 12,
  },
});
