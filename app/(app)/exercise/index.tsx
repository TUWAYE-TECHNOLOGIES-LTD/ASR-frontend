import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import {
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const CATEGORIES = [
  {
    icon: "face-man-outline",
    label: "Mouth Exercises",
    route: "/(app)/practice/sound",
  },
  {
    icon: "play-circle-outline",
    label: "Sound Practice",
    route: "/(app)/practice/sound",
  },
  {
    icon: "book-open-outline",
    label: "Word Practice",
    route: "/(app)/practice/word",
  },
  {
    icon: "text-box-outline",
    label: "Sentence Practice",
    route: "/(app)/practice/sentence",
  },
  {
    icon: "plus-circle-outline",
    label: "Breathing",
    route: "/(app)/practice/breathing",
  },
];

export default function ExerciseScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push('/(app)/therapy')} style={styles.backBtn}>
          <MaterialCommunityIcons
            name="chevron-left"
            size={28}
            color="#1E293B"
          />
        </TouchableOpacity>
        <Text style={styles.title}>Exercise Categories</Text>
      </View>

      <View style={styles.grid}>
        {CATEGORIES.map((item) => (
          <TouchableOpacity
            key={item.label}
            style={styles.card}
            activeOpacity={0.7}
            onPress={() => router.push(item.route as any)}
          >
            <MaterialCommunityIcons
              name={item.icon as any}
              size={36}
              color="#29B6F6"
            />
            <Text style={styles.cardLabel}>{item.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 20,
  },
  backBtn: { marginRight: 8 },
  title: { fontSize: 22, fontWeight: "700", color: "#1E293B" },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 16,
    gap: 16,
  },
  card: {
    width: "45%",
    backgroundColor: "white",
    borderRadius: 20,
    paddingVertical: 28,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  cardLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#334155",
    textAlign: "center",
  },
});
