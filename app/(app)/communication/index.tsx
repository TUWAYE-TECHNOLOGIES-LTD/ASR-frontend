import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { useAudioPlayer } from "expo-audio";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useASR } from "../../../hooks/useASR";
import { useAudioRecorder } from "../../../hooks/useAudioRecorder";
import { synthesizeSpeech } from "../../../services/tts.service";
import { useLang } from "../../../contexts/LanguageContext";
import { ttsService } from "../../../services/tts.service";
import { languageStore } from "../../../store/language.store";
import { LanguageToggle } from "../../../components/LanguageToggle";

const { width, height } = Dimensions.get("window");
const DRAWER_WIDTH = width * 0.78;
const PHRASES_KEY = "quick_phrases";

type QuickPhrase = { id: string; text: string; savedAt: number };

// States the screen can be in
type ScreenState = "idle" | "recording" | "processing" | "review" | "typing";

export default function CommunicationScreen() {
  const router = useRouter();
  const { t } = useLang();
  const { isRecording, audioUri, startRecording, stopRecording } = useAudioRecorder();
  const { isProcessing, result, error, processAudio } = useASR();

  const [screenState, setScreenState] = useState<ScreenState>("idle");
  const [displayText, setDisplayText] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [language, setLanguageState] = useState<"en" | "lug">("en");
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [ttsProgress, setTtsProgress] = useState(0);
  const [isTtsPlaying, setIsTtsPlaying] = useState(false);
  const ttsPlayer = useAudioPlayer(null);

  // Quick Phrases drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [phrases, setPhrases] = useState<QuickPhrase[]>([]);
  const drawerAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const backdropAnim = useRef(new Animated.Value(0)).current;

  const openDrawer = () => {
    setDrawerOpen(true);
    Animated.parallel([
      Animated.timing(drawerAnim, {
        toValue: 0,
        duration: 280,
        useNativeDriver: true,
      }),
      Animated.timing(backdropAnim, {
        toValue: 0.45,
        duration: 280,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const closeDrawer = () => {
    Animated.parallel([
      Animated.timing(drawerAnim, {
        toValue: -DRAWER_WIDTH,
        duration: 240,
        useNativeDriver: true,
      }),
      Animated.timing(backdropAnim, {
        toValue: 0,
        duration: 240,
        useNativeDriver: true,
      }),
    ]).start(() => setDrawerOpen(false));
  };

  const loadPhrases = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(PHRASES_KEY);
      setPhrases(raw ? JSON.parse(raw) : []);
    } catch {}
  }, []);

  const savePhrase = useCallback(async (text: string) => {
    const newPhrase: QuickPhrase = { id: Date.now().toString(), text: text.trim(), savedAt: Date.now() };
    const updated = [newPhrase, ...phrases].slice(0, 20); // keep last 20
    setPhrases(updated);
    await AsyncStorage.setItem(PHRASES_KEY, JSON.stringify(updated));
  }, [phrases]);

  const deletePhrase = useCallback(async (id: string) => {
    const updated = phrases.filter(p => p.id !== id);
    setPhrases(updated);
    await AsyncStorage.setItem(PHRASES_KEY, JSON.stringify(updated));
  }, [phrases]);

  // TTS play/pause state
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ttsError, setTtsError] = useState<string | null>(null);
  const [isPreparing, setIsPreparing] = useState(false);
  const ttsPlayer = useAudioPlayer(undefined);
  // Pre-generated audio URI — ready before user hits Confirm
  const pendingAudioUri = useRef<string | null>(null);
  const pendingAudioText = useRef<string | null>(null);

  const speakText = useCallback(async (text: string) => {
    try {
      setTtsError(null);
      setIsPreparing(true);
      const uri = await synthesizeSpeech(text);
      setIsPreparing(false);
      console.log("TTS file URI:", uri);
      ttsPlayer.replace({ uri });
      await ttsPlayer.play();
      setIsSpeaking(true);
    } catch (e: any) {
      setIsPreparing(false);
      console.error("TTS error:", e);
      setTtsError(e?.message ?? "Failed to play audio.");
    }
  }, [ttsPlayer]);

  // Pre-generate TTS in background as soon as transcription arrives
  const preFetchTTS = useCallback(async (text: string) => {
    try {
      pendingAudioUri.current = null;
      pendingAudioText.current = text;
      const uri = await synthesizeSpeech(text);
      // Only store if the text hasn't changed (user didn't re-speak)
      if (pendingAudioText.current === text) {
        pendingAudioUri.current = uri;
      }
    } catch {
      // Silent — if pre-fetch fails, speakText will retry on Confirm
    }
  }, []);

  // Reset speaking state when playback ends
  useEffect(() => {
    if (!ttsPlayer.playing && isSpeaking) {
      setIsSpeaking(false);
    }
  }, [ttsPlayer.playing]);

  const handlePlayAudio = async () => {
    if (!displayText) return;
    if (isSpeaking) {
      ttsPlayer.pause();
      setIsSpeaking(false);
    } else {
      // Use pre-fetched audio if available for the current text
      if (pendingAudioUri.current && pendingAudioText.current === displayText) {
        try {
          setTtsError(null);
          ttsPlayer.replace({ uri: pendingAudioUri.current });
          ttsPlayer.play();
          setIsSpeaking(true);
          pendingAudioUri.current = null;
        } catch (e: any) {
          setTtsError(e?.message ?? "Failed to play audio.");
        }
      } else {
        await speakText(displayText);
      }
  const savePhrase = useCallback(
    async (text: string) => {
      const newPhrase: QuickPhrase = {
        id: Date.now().toString(),
        text: text.trim(),
        savedAt: Date.now(),
      };
      const updated = [newPhrase, ...phrases].slice(0, 20); // keep last 20
      setPhrases(updated);
      await AsyncStorage.setItem(PHRASES_KEY, JSON.stringify(updated));
    },
    [phrases],
  );

  const deletePhrase = useCallback(
    async (id: string) => {
      const updated = phrases.filter((p) => p.id !== id);
      setPhrases(updated);
      await AsyncStorage.setItem(PHRASES_KEY, JSON.stringify(updated));
    },
    [phrases],
  );

  const speakText = async (text: string) => {
    try {
      const lang = languageStore.getState().language;
      const uri = ttsService.getAudioUrl(text, lang);
      ttsPlayer.replace({ uri });
      await ttsPlayer.play();
    } catch (e) {
      console.error("Playback error:", e);
    }
  };

  // Original recording playback
  const [isPlayingRecording, setIsPlayingRecording] = useState(false);
  const player = useAudioPlayer(audioUri ?? undefined);

  const handlePlayRecording = async () => {
    if (!audioUri) return;
    try {
      if (isPlayingRecording) {
        player.pause();
        setIsPlayingRecording(false);
      } else {
        player.seekTo(0);
        player.play();
        setIsPlayingRecording(true);
      }
    } catch (e) {
      console.error("Playback error", e);
    }
  };

  // Reset playing state when recording finishes
  useEffect(() => {
    if (!player.playing && isPlayingRecording) {
      setIsPlayingRecording(false);
    }
  }, [player.playing]);

  // Recording timer
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isRecording) {
      setRecordingDuration(0);
      interval = setInterval(() => {
        setRecordingDuration((prev) => prev + 1);
      }, 1000);
    } else {
      setRecordingDuration(0);
    }
    return () => clearInterval(interval);
  }, [isRecording]);

  // Sync language from global store
  useEffect(() => {
    // Initial sync
    setLanguageState(languageStore.getState().language);

    // Poll every 500ms to check for language changes
    const interval = setInterval(() => {
      const currentLanguage = languageStore.getState().language;
      setLanguageState(currentLanguage);
    }, 500);

    return () => clearInterval(interval);
  }, []);

  // Track TTS playback progress
  useEffect(() => {
    const interval = setInterval(() => {
      if (ttsPlayer.playing && ttsPlayer.duration > 0) {
        const progress = (ttsPlayer.currentTime / ttsPlayer.duration) * 100;
        setTtsProgress(Math.min(progress, 100));
        setIsTtsPlaying(true);
      } else {
        setIsTtsPlaying(false);
      }
    }, 100);
    return () => clearInterval(interval);
  }, [ttsPlayer]);

  useEffect(() => {
    loadPhrases();
  }, []);

  // Ripple animations
  const ring1 = useRef(new Animated.Value(1)).current;
  const ring2 = useRef(new Animated.Value(1)).current;
  const ring3 = useRef(new Animated.Value(1)).current;
  const ringOpacity1 = useRef(new Animated.Value(0.5)).current;
  const ringOpacity2 = useRef(new Animated.Value(0.35)).current;
  const ringOpacity3 = useRef(new Animated.Value(0.2)).current;
  const rippleAnim = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    if (isRecording) {
      const animate = () => {
        rippleAnim.current = Animated.loop(
          Animated.parallel([
            Animated.sequence([
              Animated.timing(ring1, {
                toValue: 1.15,
                duration: 900,
                useNativeDriver: true,
              }),
              Animated.timing(ring1, {
                toValue: 1,
                duration: 900,
                useNativeDriver: true,
              }),
            ]),
            Animated.sequence([
              Animated.timing(ring2, {
                toValue: 1.28,
                duration: 1100,
                useNativeDriver: true,
              }),
              Animated.timing(ring2, {
                toValue: 1,
                duration: 1100,
                useNativeDriver: true,
              }),
            ]),
            Animated.sequence([
              Animated.timing(ring3, {
                toValue: 1.42,
                duration: 1300,
                useNativeDriver: true,
              }),
              Animated.timing(ring3, {
                toValue: 1,
                duration: 1300,
                useNativeDriver: true,
              }),
            ]),
          ]),
        );
        rippleAnim.current.start();
      };
      animate();
    } else {
      rippleAnim.current?.stop();
      ring1.setValue(1);
      ring2.setValue(1);
      ring3.setValue(1);
    }
    return () => rippleAnim.current?.stop();
  }, [isRecording]);

  useEffect(() => {
    if (result) {
      setDisplayText(result);
      setScreenState("review");
      // Start pre-generating TTS in background while user reviews
      preFetchTTS(result);
    }
  }, [result]);

  useEffect(() => {
    if (isProcessing) setScreenState("processing");
    else if (!isRecording && !result) setScreenState("idle");
  }, [isProcessing]);

  useEffect(() => {
    if (isRecording) setScreenState("recording");
  }, [isRecording]);

  useEffect(() => {
    if (audioUri) processAudio(audioUri);
  }, [audioUri]);

  const handleMicPress = async () => {
    if (!isRecording) {
      setDisplayText("");
      await startRecording();
    } else {
      await stopRecording();
    }
  };

  const handleReSpeak = async () => {
    pendingAudioUri.current = null;
    pendingAudioText.current = null;
    setDisplayText("");
    await startRecording();
  };

  const handleConfirm = async () => {
    const text = displayText.trim();
    if (text) await savePhrase(text);
    setIsEditing(false);
    setDisplayText("");
    setScreenState("idle");
    setTtsError(null);
    if (!text) return;
    // Use pre-fetched audio if ready, otherwise generate now
    if (pendingAudioUri.current && pendingAudioText.current === text) {
      try {
        ttsPlayer.replace({ uri: pendingAudioUri.current });
        ttsPlayer.play();
        setIsSpeaking(true);
        pendingAudioUri.current = null;
      } catch {
        speakText(text);
      }
    } else {
      speakText(text);
    }
    if (displayText.trim()) {
      await savePhrase(displayText.trim());
      await speakText(displayText.trim());
    }
    setIsEditing(false);
    setDisplayText("");
    setScreenState("idle");
  };

  const handlePlayAudio = async () => {
    if (!displayText) return;
    await speakText(displayText);
  };

  const handleTypeMode = () => {
    setDisplayText("");
    setScreenState("typing");
    setIsEditing(true);
  };

  const micSize = width * 0.36;
  const isActive = screenState === "recording";
  const showReview = screenState === "review" || screenState === "typing";

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={openDrawer} activeOpacity={0.7}>
          <Ionicons name="menu" color="#1E293B" size={28} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("comm_header")}</Text>
        <TouchableOpacity onPress={() => router.push("/(app)/home" as any)} activeOpacity={0.7}>
          <Ionicons name="chevron-back" color="#1E293B" size={28} />
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Let's Talk</Text>
          <LanguageToggle />
        </View>
        <TouchableOpacity
          onPress={() => router.push("/(app)/home" as any)}
          style={styles.backButton}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" color="white" size={24} />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.body}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Mic area with ripple rings */}
          <View style={styles.micArea}>
            {/* Ripple rings — only 2 rings to stay within bounds */}
            <Animated.View
              style={[
                styles.ring,
                styles.ring2,
                { transform: [{ scale: ring2 }], opacity: ringOpacity2 },
              ]}
            />
            <Animated.View
              style={[
                styles.ring,
                styles.ring1,
                { transform: [{ scale: ring1 }], opacity: ringOpacity1 },
              ]}
            />

            {/* Mic button */}
            <TouchableOpacity
              activeOpacity={0.85}
              style={[
                styles.micButton,
                { width: micSize, height: micSize, borderRadius: micSize / 2 },
                isActive && styles.micButtonActive,
              ]}
              onPress={handleMicPress}
              disabled={screenState === "processing"}
            >
              {screenState === "processing" ? (
                <ActivityIndicator color={GREEN} size="large" />
              ) : (
                <>
                  <Ionicons
                    name={isActive ? "stop" : "mic"}
                    color={isActive ? "#EF4444" : GREEN}
                    size={36}
                  />
                  <Text style={[styles.tapLabel, isActive && styles.tapLabelActive]}>
                    {isActive ? t("comm_tap_stop") : t("comm_tap_record")}
                  <Text
                    style={[styles.tapLabel, isActive && styles.tapLabelActive]}
                  >
                    {isActive ? "tap to stop" : "tap to record"}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* State label */}
          <Text style={styles.stateLabel}>
            {screenState === "idle" && t("comm_tap_mic")}
            {screenState === "recording" && t("comm_listening")}
            {screenState === "processing" && t("comm_transcribing")}
            {screenState === "review" && t("comm_review")}
            {screenState === "typing" && t("comm_type")}
          {/* State label + Recording timer + Language */}
          <View style={styles.stateContainer}>
            <Text style={styles.stateLabel}>
              {screenState === "idle" && "Tap the mic to speak"}
              {screenState === "recording" && "Listening... tap to stop"}
              {screenState === "processing" && "Transcribing..."}
              {screenState === "review" && "REVIEW YOUR MESSAGE"}
              {screenState === "typing" && "Type your message"}
            </Text>
            {screenState === "recording" && (
              <Text style={styles.recordingTimer}>
                {String(Math.floor(recordingDuration / 60)).padStart(2, "0")}:
                {String(recordingDuration % 60).padStart(2, "0")}
              </Text>
            )}
          </View>

          {/* Active Language Indicator */}
          <Text style={styles.languageIndicator}>
            Using{" "}
            <Text style={styles.languageIndicatorBold}>
              {language === "en" ? "English" : "Luganda"}
            </Text>
          </Text>

          {/* Text box — always visible, editable in review/typing */}
          <View style={styles.textCard}>
            {isEditing ? (
              <TextInput
                style={styles.textInput}
                value={displayText}
                onChangeText={setDisplayText}
                multiline
                autoFocus
                placeholder={t("comm_type_placeholder")}
                placeholderTextColor="#CBD5E1"
              />
            ) : (
              <Text
                style={
                  displayText ? styles.outputText : styles.outputPlaceholder
                }
              >
                {displayText || t("comm_placeholder")}
              </Text>
            )}
            <View style={styles.textCardActions}>
              {/* Replay original recording */}
              {audioUri && screenState === "review" && (
                <TouchableOpacity
                  style={styles.cardActionBtn}
                  onPress={handlePlayRecording}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name={isPlayingRecording ? "pause-circle" : "play-circle"}
                    size={22}
                    color="#64748B"
                  />
                </TouchableOpacity>
              )}
              {showReview && (
                <TouchableOpacity
                  style={styles.cardActionBtn}
                  onPress={() => setIsEditing(!isEditing)}
                >
                  <Ionicons
                    name={isEditing ? "checkmark" : "pencil"}
                    size={18}
                    color="#00A8E8"
                  />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Review confirmation row */}
          {showReview && (
            <View style={styles.reviewSection}>
              <Text style={styles.reviewQuestion}>{t("comm_correct")}</Text>
              <View style={styles.reviewButtons}>
                <TouchableOpacity
                  style={[styles.reviewBtn, styles.confirmBtn]}
                  activeOpacity={0.8}
                  onPress={handleConfirm}
                >
                  {isPreparing ? (
                    <ActivityIndicator color="white" size="small" />
                  ) : (
                    <Ionicons name="checkmark-circle" size={20} color="white" />
                  )}
                  <Text style={styles.reviewBtnText}>
                    {isPreparing ? t("comm_preparing") : t("comm_confirm")}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.reviewBtn, styles.respeakBtn]}
                  activeOpacity={0.8}
                  onPress={handleReSpeak}
                >
                  <Ionicons name="mic" size={20} color="white" />
                  <Text style={styles.reviewBtnText}>{t("comm_respeak")}</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {error && !isProcessing && (
            <Text style={styles.errorText}>{error}</Text>
          )}
          {ttsError && (
            <Text style={styles.errorText}>{ttsError}</Text>
          )}

          <View style={{ height: 20 }} />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* TTS Playback Progress Bar */}
      {isTtsPlaying && (
        <View style={styles.progressBarContainer}>
          <View style={[styles.progressBar, { width: `${ttsProgress}%` }]} />
        </View>
      )}

      {/* Bottom action bar */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.bottomIconBtn}
          onPress={handleTypeMode}
          activeOpacity={0.7}
        >
          <Ionicons name="keypad-outline" size={26} color="#64748B" />
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.playAudioBtn,
            !displayText && styles.playAudioDisabled,
            isSpeaking && styles.playAudioPausing,
          ]}
          activeOpacity={0.8}
          onPress={handlePlayAudio}
          disabled={!displayText}
        >
          <Ionicons name={isSpeaking ? "pause" : "volume-high"} size={22} color="white" />
          <Text style={styles.playAudioText}>{isSpeaking ? t("comm_pause") : t("comm_play")}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.callBtn}
          activeOpacity={0.8}
          onPress={() => router.push("/(app)/therapy/guardian" as any)}
        >
          <Ionicons name="call" color="white" size={24} />
        </TouchableOpacity>
      </View>

      {/* Drawer backdrop */}
      {drawerOpen && (
        <TouchableWithoutFeedback onPress={closeDrawer}>
          <Animated.View style={[styles.backdrop, { opacity: backdropAnim }]} />
        </TouchableWithoutFeedback>
      )}

      {/* Quick Phrases Drawer */}
      <Animated.View
        style={[styles.drawer, { transform: [{ translateX: drawerAnim }] }]}
      >
        <SafeAreaView style={{ flex: 1 }} edges={["top", "bottom"]}>
          <View style={styles.drawerHeader}>
            <Text style={styles.drawerTitle}>{t("comm_quick_phrases")}</Text>
            <TouchableOpacity onPress={closeDrawer} activeOpacity={0.7}>
              <Ionicons name="close" size={26} color="#1E293B" />
            </TouchableOpacity>
          </View>
          <ScrollView
            contentContainerStyle={styles.drawerList}
            showsVerticalScrollIndicator={false}
          >
            {phrases.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="chatbubble-ellipses-outline" size={48} color="#CBD5E1" />
                <Text style={styles.emptyText}>{t("comm_no_phrases")}</Text>
                <Text style={styles.emptySubText}>{t("comm_no_phrases_sub")}</Text>
                <Ionicons
                  name="chatbubble-ellipses-outline"
                  size={48}
                  color="#CBD5E1"
                />
                <Text style={styles.emptyText}>No saved phrases yet.</Text>
                <Text style={styles.emptySubText}>
                  Record a message and confirm it to save it here.
                </Text>
              </View>
            ) : (
              phrases.map((phrase) => (
                <View key={phrase.id} style={styles.phraseCard}>
                  <Text style={styles.phraseText} numberOfLines={3}>
                    {phrase.text}
                  </Text>
                  <View style={styles.phraseActions}>
                    <TouchableOpacity
                      style={styles.phrasePlayBtn}
                      onPress={() => speakText(phrase.text)}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="play" size={16} color="white" />
                      <Text style={styles.phrasePlayText}>{t("comm_play_btn")}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.phraseDeleteBtn}
                      onPress={() => deletePhrase(phrase.id)}
                      activeOpacity={0.7}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={16}
                        color="#EF4444"
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </ScrollView>
        </SafeAreaView>
      </Animated.View>
    </SafeAreaView>
  );
}

const GREEN = "#3DC896";
const GREEN_LIGHT = "#E8FAF3";

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F9FF", flexDirection: "column" },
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
  headerCenter: {
    flex: 1,
    alignItems: "center",
    gap: 8,
  },
  headerTitle: { fontSize: 18, fontWeight: "700", color: "#1E293B" },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "#0EA5E9",
    justifyContent: "center",
    alignItems: "center",
    ...Platform.select({
      ios: {
        shadowColor: "#0EA5E9",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
      },
      android: { elevation: 4 },
    }),
  },
  body: {
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 30,
    paddingBottom: 16,
  },
  tapLabel: {
    fontSize: 10,
    fontWeight: "600",
    color: GREEN,
    letterSpacing: 0.5,
    marginTop: 4,
    textTransform: "lowercase",
  },
  tapLabelActive: { color: "#EF4444" },
  micArea: {
    width: width * 0.72,
    height: width * 0.72,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  ring: {
    position: "absolute",
    borderRadius: 999,
    backgroundColor: "transparent",
    borderWidth: 2,
    borderColor: GREEN,
  },
  ring1: { width: width * 0.5, height: width * 0.5 },
  ring2: { width: width * 0.62, height: width * 0.62 },
  micButton: {
    backgroundColor: "white",
    borderWidth: 2,
    borderColor: GREEN,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
    ...Platform.select({
      ios: {
        shadowColor: GREEN,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.2,
        shadowRadius: 16,
      },
      android: { elevation: 6 },
    }),
  },
  micButtonActive: { borderColor: "#EF4444" },
  keyboardFab: {
    position: "absolute",
    left: 0,
    top: "40%",
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "white",
    justifyContent: "center",
    alignItems: "center",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 6,
      },
      android: { elevation: 4 },
    }),
  },
  stateLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#64748B",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    textAlign: "center",
  },
  stateContainer: {
    alignItems: "center",
    gap: 6,
    marginBottom: 12,
  },
  recordingTimer: {
    fontSize: 12,
    fontWeight: "600",
    color: "#EF4444",
    letterSpacing: 0.5,
  },
  languageIndicator: {
    fontSize: 12,
    color: "#64748B",
    marginBottom: 16,
    textAlign: "center",
  },
  languageIndicatorBold: {
    fontWeight: "700",
    color: "#0EA5E9",
  },
  progressBarContainer: {
    height: 3,
    backgroundColor: "#F1F5F9",
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    backgroundColor: "#0EA5E9",
  },
  textCard: {
    width: "100%",
    backgroundColor: "white",
    borderRadius: 16,
    padding: 18,
    minHeight: 100,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginBottom: 16,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
      },
      android: { elevation: 2 },
    }),
  },
  textInput: {
    fontSize: 17,
    color: "#1E293B",
    lineHeight: 26,
    minHeight: 80,
    textAlignVertical: "top",
  },
  outputText: { fontSize: 17, color: "#1E293B", lineHeight: 26 },
  outputPlaceholder: {
    fontSize: 15,
    color: "#94A3B8",
    fontStyle: "italic",
    lineHeight: 24,
  },
  editIcon: { position: "absolute", top: 12, right: 14 },
  textCardActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 10,
    marginTop: 8,
  },
  cardActionBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#F1F5F9",
    justifyContent: "center",
    alignItems: "center",
  },
  reviewSection: { width: "100%", alignItems: "center", marginBottom: 12 },
  reviewQuestion: {
    fontSize: 15,
    color: "#475569",
    fontWeight: "600",
    marginBottom: 14,
  },
  reviewButtons: { flexDirection: "row", gap: 14, width: "100%" },
  reviewBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
  },
  confirmBtn: {
    backgroundColor: GREEN,
    ...Platform.select({
      ios: {
        shadowColor: GREEN,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: { elevation: 4 },
    }),
  },
  respeakBtn: {
    backgroundColor: "#F472B6",
    ...Platform.select({
      ios: {
        shadowColor: "#F472B6",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: { elevation: 4 },
    }),
  },
  reviewBtnText: { color: "white", fontWeight: "700", fontSize: 15 },
  errorText: {
    fontSize: 13,
    color: "#EF4444",
    textAlign: "center",
    marginTop: 8,
  },
  bottomBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: "white",
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  bottomIconBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#F1F5F9",
    justifyContent: "center",
    alignItems: "center",
  },
  playAudioBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#00A8E8",
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 30,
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
  playAudioDisabled: { opacity: 0.4 },
  playAudioPausing: { backgroundColor: "#F59E0B" },
  playAudioText: {
    color: "white",
    fontWeight: "700",
    fontSize: 15,
    letterSpacing: 0.5,
  },
  languageBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#7C3AED",
    justifyContent: "center",
    alignItems: "center",
    ...Platform.select({
      ios: {
        shadowColor: "#7C3AED",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: { elevation: 4 },
    }),
  },
  languageBtnText: {
    color: "white",
    fontWeight: "700",
    fontSize: 12,
  },
  callBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#3DC896",
    justifyContent: "center",
    alignItems: "center",
    ...Platform.select({
      ios: {
        shadowColor: "#3DC896",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 8,
      },
      android: { elevation: 6 },
    }),
  },

  // Drawer
  backdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#000",
    zIndex: 10,
  },
  drawer: {
    position: "absolute",
    top: 0,
    left: 0,
    bottom: 0,
    width: DRAWER_WIDTH,
    backgroundColor: "white",
    zIndex: 20,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 4, height: 0 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
      },
      android: { elevation: 16 },
    }),
  },
  drawerHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  drawerTitle: { fontSize: 18, fontWeight: "700", color: "#1E293B" },
  drawerList: { padding: 16, gap: 12 },
  emptyState: { alignItems: "center", paddingTop: 60, paddingHorizontal: 20 },
  emptyText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#94A3B8",
    marginTop: 16,
  },
  emptySubText: {
    fontSize: 13,
    color: "#CBD5E1",
    textAlign: "center",
    marginTop: 8,
    lineHeight: 20,
  },
  phraseCard: {
    backgroundColor: "#F8FAFC",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  phraseText: {
    fontSize: 15,
    color: "#1E293B",
    lineHeight: 22,
    marginBottom: 10,
  },
  phraseActions: { flexDirection: "row", alignItems: "center", gap: 10 },
  phrasePlayBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: GREEN,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
  },
  phrasePlayText: { color: "white", fontSize: 13, fontWeight: "700" },
  phraseDeleteBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#FEE2E2",
    justifyContent: "center",
    alignItems: "center",
  },
});
