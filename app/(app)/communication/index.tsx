import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const { width } = Dimensions.get("window");

export default function CommunicationScreen() {
  const router = useRouter();
  const [isRecording, setIsRecording] = useState(false);
  const [transcribedText, setTranscribedText] = useState("");
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const handleMicPress = () => {
    setIsRecording(!isRecording);

    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.93,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();

    if (!isRecording) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.08,
            duration: 900,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 900,
            useNativeDriver: true,
          }),
        ]),
      ).start();
    } else {
      pulseAnim.setValue(1);
      // Placeholder: set transcribed text after "recording"
      setTranscribedText("I would like some water please.");
    }
  };

  const handleClear = () => setTranscribedText("");

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.push("/(app)/home" as any)}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-left" color="#1E293B" size={28} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Let's Talk</Text>
        <Ionicons name="information-circle-outline" size={24} color="#94A3B8" />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Subtitle */}
        <Text style={styles.subtitle}>
          Tap the microphone and speak clearly
        </Text>

        {/* Mic Button Card */}
        <View style={styles.micCard}>
          <Animated.View
            style={{
              transform: [
                { scale: scaleAnim },
                { scale: isRecording ? pulseAnim : 1 },
              ],
            }}
          >
            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.micButton, isRecording && styles.micButtonActive]}
              onPress={handleMicPress}
            >
              <Ionicons
                name={isRecording ? "stop" : "mic"}
                color="white"
                size={48}
              />
            </TouchableOpacity>
          </Animated.View>

          <Text style={styles.micLabel}>
            {isRecording ? "Tap to stop" : "Tap to speak"}
          </Text>

          {isRecording && (
            <View style={styles.listeningBadge}>
              <View style={styles.listeningDot} />
              <Text style={styles.listeningText}>Listening...</Text>
            </View>
          )}
        </View>

        {/* Text Output Card */}
        <View style={styles.outputCard}>
          <View style={styles.outputHeader}>
            <Text style={styles.outputLabel}>Speech Output</Text>
            <TouchableOpacity onPress={handleClear}>
              <Text style={styles.clearText}>Clear</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.outputBody}>
            <Text style={transcribedText ? styles.outputText : styles.outputPlaceholder}>
              {transcribedText || "Your speech will appear here..."}
            </Text>
          </View>
        </View>

        {/* Send Button */}
        <TouchableOpacity
          style={[styles.sendButton, !transcribedText && styles.sendButtonDisabled]}
          activeOpacity={0.8}
          disabled={!transcribedText}
        >
          <Ionicons name="send" color="white" size={20} />
          <Text style={styles.sendButtonText}>Send Message</Text>
        </TouchableOpacity>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Floating Emergency Button */}
      <TouchableOpacity
        style={styles.fab}
        activeOpacity={0.8}
        onPress={() => router.push("/(app)/therapy/guardian" as any)}
      >
        <Ionicons name="call" color="white" size={26} />
      </TouchableOpacity>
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
    fontSize: 18,
    fontWeight: "700",
    color: "#1E293B",
  },
  scrollContent: {
    padding: 20,
    alignItems: "center",
  },
  subtitle: {
    fontSize: 15,
    color: "#64748B",
    marginBottom: 28,
    textAlign: "center",
    lineHeight: 22,
  },
  micCard: {
    backgroundColor: "white",
    borderRadius: 24,
    padding: 36,
    alignItems: "center",
    width: "100%",
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
      },
      android: { elevation: 3 },
    }),
  },
  micButton: {
    width: width * 0.38,
    height: width * 0.38,
    borderRadius: (width * 0.38) / 2,
    backgroundColor: "#00A8E8",
    justifyContent: "center",
    alignItems: "center",
    ...Platform.select({
      ios: {
        shadowColor: "#00A8E8",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.35,
        shadowRadius: 16,
      },
      android: { elevation: 10 },
    }),
  },
  micButtonActive: {
    backgroundColor: "#EF4444",
    ...Platform.select({
      ios: {
        shadowColor: "#EF4444",
      },
      android: {},
    }),
  },
  micLabel: {
    marginTop: 18,
    fontSize: 16,
    fontWeight: "600",
    color: "#475569",
  },
  listeningBadge: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
    backgroundColor: "#FEF2F2",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
  },
  listeningDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#EF4444",
    marginRight: 8,
  },
  listeningText: {
    color: "#EF4444",
    fontSize: 13,
    fontWeight: "600",
  },
  outputCard: {
    backgroundColor: "white",
    borderRadius: 20,
    width: "100%",
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    overflow: "hidden",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
      },
      android: { elevation: 2 },
    }),
  },
  outputHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
    backgroundColor: "#F8FAFC",
  },
  outputLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#64748B",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  clearText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#00A8E8",
  },
  outputBody: {
    minHeight: 140,
    padding: 18,
    justifyContent: "center",
  },
  outputText: {
    fontSize: 18,
    color: "#1E293B",
    lineHeight: 28,
    fontWeight: "500",
  },
  outputPlaceholder: {
    fontSize: 16,
    color: "#CBD5E1",
    textAlign: "center",
    fontStyle: "italic",
  },
  sendButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: "#00A8E8",
    borderRadius: 16,
    paddingVertical: 16,
    width: "100%",
    ...Platform.select({
      ios: {
        shadowColor: "#00A8E8",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
      },
      android: { elevation: 6 },
    }),
  },
  sendButtonDisabled: {
    opacity: 0.4,
  },
  sendButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "700",
  },
  fab: {
    position: "absolute",
    bottom: 90,
    right: 20,
    backgroundColor: "#EF4444",
    width: 60,
    height: 60,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    ...Platform.select({
      ios: {
        shadowColor: "#EF4444",
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.4,
        shadowRadius: 12,
      },
      android: { elevation: 10 },
    }),
  },
});
