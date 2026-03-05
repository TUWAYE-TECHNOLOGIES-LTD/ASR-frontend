import { Ionicons, MaterialIcons } from "@expo/vector-icons";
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

const CATEGORIES = [
  {
    icon: "barbell-outline",
    label: "Mouth Exercises",
    route: "/(app)/practice/sound",
  },
  {
    icon: "play-circle-outline",
    label: "Sound Practice",
    route: "/(app)/practice/sound",
  },
  {
    icon: "book-outline",
    label: "Word Practice",
    route: "/(app)/practice/word",
  },
  {
    icon: "document-text-outline",
    label: "Sentence Practice",
    route: "/(app)/practice/sentence",
  },
  {
    icon: "add-outline",
    label: "Breathing",
    route: "/(app)/practice/breathing",
  },
];

export default function ExerciseScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.push("/(app)/therapy" as any)}
        >
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Exercise Categories</Text>
        <View style={styles.rightSpacer} />
      </View>

      {/* GRID */}
      <ScrollView contentContainerStyle={styles.grid}>
        {CATEGORIES.map((item) => (
          <TouchableOpacity
            key={item.label}
            style={styles.card}
            activeOpacity={0.7}
            onPress={() => router.push(item.route as any)}
          >
            <Ionicons name={item.icon as any} size={42} color="#2AA3E3" />
            <Text style={styles.cardText}>{item.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* FLOATING CALL BUTTON */}
      <TouchableOpacity style={styles.fab}>
        <MaterialIcons name="call" size={26} color="#fff" />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#DCEAF1" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 30,
    backgroundColor: "#fff",
  },
  backButton: { padding: 8 },
  rightSpacer: { width: 32 },
  headerTitle: { fontSize: 18, fontWeight: "600" },
  grid: {
    padding: 16,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  card: {
    width: "48%",
    backgroundColor: "#F2F2F2",
    borderRadius: 14,
    paddingVertical: 26,
    alignItems: "center",
    marginBottom: 16,
  },
  cardText: { marginTop: 10, fontWeight: "600", textAlign: "center" },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 90,
    backgroundColor: "#E84C63",
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    elevation: 5,
  },
});
