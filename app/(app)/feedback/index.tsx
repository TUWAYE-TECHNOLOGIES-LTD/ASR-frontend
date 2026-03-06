import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Circle, Svg } from "react-native-svg";

export default function FeedbackScreen() {
  const router = useRouter();
  const score = 85;
  const fluencyProgress = 0.75;

  const radius = 70;
  const strokeWidth = 12;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.push("/(app)/practice" as any)}
          style={styles.backButton}
        >
          <Ionicons name="chevron-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Feedback</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Pronunciation Score Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Pronunciation Score</Text>
          <View style={styles.circleContainer}>
            <Svg width={160} height={160}>
              <Circle
                cx={80}
                cy={80}
                r={radius}
                stroke="#E0E0E0"
                strokeWidth={strokeWidth}
                fill="none"
              />
              <Circle
                cx={80}
                cy={80}
                r={radius}
                stroke="#00A8E8"
                strokeWidth={strokeWidth}
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                rotation="-90"
                origin="80, 80"
              />
            </Svg>
            <View style={styles.scoreTextContainer}>
              <Text style={styles.scoreText}>{score}%</Text>
            </View>
          </View>
          <Text style={styles.feedbackText}>
            Excellent! Keep up the great work.
          </Text>
        </View>

        {/* Fluency Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Fluency</Text>
          <View style={styles.progressBarContainer}>
            <View
              style={[
                styles.progressBarFill,
                { width: `${fluencyProgress * 100}%` },
              ]}
            />
          </View>
          <Text style={styles.fluencyText}>
            Smooth and steady speaking rhythm.
          </Text>
        </View>

        {/* Weak Sounds Detected Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Weak Sounds Detected</Text>
          <View style={styles.soundsContainer}>
            <View style={styles.soundRow}>
              {["R", "S", "Th"].map((s) => (
                <View key={s} style={styles.soundBadge}>
                  <Ionicons
                    name="volume-medium-outline"
                    size={16}
                    color="#666"
                  />
                  <Text style={styles.soundText}>{s}</Text>
                </View>
              ))}
            </View>
            <View style={styles.soundRow}>
              <View style={styles.soundBadge}>
                <Ionicons name="volume-medium-outline" size={16} color="#666" />
                <Text style={styles.soundText}>L</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Finish Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.finishButton}
          onPress={() => router.push("/(app)/home" as any)}
          activeOpacity={0.9}
        >
          <Ionicons name="trophy" size={24} color="#fff" />
          <Text style={styles.finishButtonText}>FINISH</Text>
        </TouchableOpacity>
      </View>

      {/* Floating Call Button */}
      <TouchableOpacity
        style={styles.floatingButton}
        onPress={() => router.push("/(app)/therapy/guardian" as any)}
        activeOpacity={0.8}
      >
        <Ionicons name="call" size={26} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F9FC",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 16,
    backgroundColor: "#fff",
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1A1A1A",
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 24,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1A1A1A",
    marginBottom: 20,
  },
  circleContainer: {
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 20,
    position: "relative",
  },
  scoreTextContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
  },
  scoreText: {
    fontSize: 48,
    fontWeight: "700",
    color: "#00A8E8",
  },
  feedbackText: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    marginTop: 8,
  },
  progressBarContainer: {
    height: 12,
    backgroundColor: "#E8F5E9",
    borderRadius: 6,
    overflow: "hidden",
    marginBottom: 16,
  },
  progressBarFill: {
    height: "100%",
    backgroundColor: "#4CAF50",
    borderRadius: 6,
  },
  fluencyText: {
    fontSize: 14,
    color: "#666",
  },
  soundsContainer: {
    gap: 12,
  },
  soundRow: {
    flexDirection: "row",
    gap: 12,
    justifyContent: "center",
  },
  soundBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F5F5F5",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
    minWidth: 80,
  },
  soundText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  footer: {
    paddingHorizontal: 20,
    paddingBottom: 100,
    paddingTop: 16,
    backgroundColor: "#fff",
  },
  finishButton: {
    flexDirection: "row",
    backgroundColor: "#00A8E8",
    paddingVertical: 18,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
    shadowColor: "#00A8E8",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  finishButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#fff",
    letterSpacing: 1,
  },
  floatingButton: {
    position: "absolute",
    bottom: 120,
    right: 20,
    width: 60,
    height: 60,
    backgroundColor: "#E91E63",
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#E91E63",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
});
