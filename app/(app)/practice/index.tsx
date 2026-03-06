import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function PracticeHubScreen() {
  const router = useRouter();

  const exercises = [
    {
      id: "sound",
      title: "Sound Practice",
      description: "Master individual sounds and phonemes",
      icon: "volume-high",
      color: "#3B82F6",
      bgColor: "#EFF6FF",
      route: "/(app)/practice/sound",
    },
    {
      id: "word",
      title: "Word Practice",
      description: "Build vocabulary and pronunciation",
      icon: "text",
      color: "#8B5CF6",
      bgColor: "#F5F3FF",
      route: "/(app)/practice/word",
    },
    {
      id: "sentence",
      title: "Sentence Practice",
      description: "Practice complete phrases and sentences",
      icon: "format-text",
      color: "#EC4899",
      bgColor: "#FDF2F8",
      route: "/(app)/practice/sentence",
    },
    {
      id: "breathing",
      title: "Breathing Exercise",
      description: "Calm breathing for better speech control",
      icon: "lungs",
      color: "#10B981",
      bgColor: "#F0FDF4",
      route: "/(app)/practice/breathing",
    },
    {
      id: "voice",
      title: "Voice Recording",
      description: "Record and analyze your voice",
      icon: "microphone-variant",
      color: "#F59E0B",
      bgColor: "#FFFBEB",
      route: "/(app)/practice/voice",
    },
  ];

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push("/(app)/exercise" as any)}>
          <MaterialCommunityIcons
            name="chevron-left"
            size={28}
            color="#1E293B"
          />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Practice Hub</Text>
        <MaterialCommunityIcons
          name="information-outline"
          size={24}
          color="#94A3B8"
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.subtitle}>
          Choose an exercise to improve your speech skills
        </Text>

        {exercises.map((exercise) => (
          <TouchableOpacity
            key={exercise.id}
            style={styles.card}
            onPress={() => router.push(exercise.route as any)}
            activeOpacity={0.7}
          >
            <View
              style={[styles.iconBox, { backgroundColor: exercise.bgColor }]}
            >
              <MaterialCommunityIcons
                name={exercise.icon as any}
                size={32}
                color={exercise.color}
              />
            </View>
            <View style={styles.cardContent}>
              <Text style={styles.cardTitle}>{exercise.title}</Text>
              <Text style={styles.cardDescription}>{exercise.description}</Text>
            </View>
            <MaterialCommunityIcons
              name="chevron-right"
              size={24}
              color="#CBD5E1"
            />
          </TouchableOpacity>
        ))}

        <View style={{ height: 20 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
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
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1E293B",
  },
  scrollContent: {
    padding: 20,
  },
  subtitle: {
    fontSize: 15,
    color: "#64748B",
    marginBottom: 25,
    lineHeight: 22,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    borderRadius: 20,
    padding: 18,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  iconBox: {
    width: 60,
    height: 60,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  cardContent: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#1E293B",
    marginBottom: 4,
  },
  cardDescription: {
    fontSize: 13,
    color: "#64748B",
    lineHeight: 18,
  },
});
