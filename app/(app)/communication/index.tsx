import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { useAudioPlayer } from "expo-audio";
import * as Speech from "expo-speech";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Modal,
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
import { colors } from "../../../constants/colors";
import { spacing } from "../../../constants/spacing";
import { typography } from "../../../constants/typography";

const { width, height } = Dimensions.get("window");
const DRAWER_WIDTH = width * 0.78;
const PHRASES_KEY = "quick_phrases";
const VOICE_RECORDINGS_KEY = "voice_recordings";
const GREEN = "#3DC896";
const GREEN_LIGHT = "#E8FAF3";

type QuickPhrase = { id: string; text: string; savedAt: number };
type ScreenState = "idle" | "recording" | "processing" | "review" | "typing";

interface VoiceRecording {
  id: string;
  audioUri: string;
  transcription: string;
  rating: number;
  timestamp: number;
  date: string;
}

export default function CommunicationScreen() {
  const router = useRouter();
  const { t } = useLang();
  const { isRecording, audioUri, startRecording, stopRecording } =
    useAudioRecorder();
  const { isProcessing, result, error, processAudio } = useASR();

  const [screenState, setScreenState] = useState<ScreenState>("idle");
  const [displayText, setDisplayText] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [language, setLanguageState] = useState<"en" | "lug">("en");
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [ttsProgress, setTtsProgress] = useState(0);
  const [isTtsPlaying, setIsTtsPlaying] = useState(false);
  const [isPreparing, setIsPreparing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ttsError, setTtsError] = useState<string | null>(null);
  const ttsPlayer = useAudioPlayer(null);

  // Star rating popup state
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [pendingRecording, setPendingRecording] = useState<{
    audioUri: string;
    transcription: string;
  } | null>(null);
  const [selectedRating, setSelectedRating] = useState(0);

  // Quick Phrases drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<"phrases" | "recordings">("phrases");
  const [phrases, setPhrases] = useState<QuickPhrase[]>([]);
  const [recordings, setRecordings] = useState<VoiceRecording[]>([]);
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

  const loadRecordings = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(VOICE_RECORDINGS_KEY);
      setRecordings(raw ? JSON.parse(raw) : []);
    } catch {}
  }, []);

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

  const speakText = (text: string) => {
    Speech.speak(text, { language: "en" });
  };

  // Refs for pending TTS audio
  const pendingAudioUri = useRef<string | null>(null);
  const pendingAudioText = useRef<string | null>(null);
  const currentAudioUri = useRef<string | null>(null);

  const preFetchTTS = useCallback(async (text: string) => {
    try {
      pendingAudioUri.current = null;
      pendingAudioText.current = text;
      setIsPreparing(true);
      const uri = await synthesizeSpeech(text);
      // Only store if the text hasn't changed (user didn't re-speak)
      if (pendingAudioText.current === text) {
        pendingAudioUri.current = uri;
      }
    } catch (e: any) {
      console.error("TTS prefetch error:", e);
    } finally {
      setIsPreparing(false);
    }
  }, []);

  const handlePlayAudio = useCallback(async () => {
    if (!displayText) return;
    try {
      if (isSpeaking) {
        ttsPlayer.pause();
        setIsSpeaking(false);
      } else {
        setTtsError(null);
        // If audio not loaded yet, synthesize it
        if (!currentAudioUri.current) {
          const uri = await synthesizeSpeech(displayText);
          currentAudioUri.current = uri;
          ttsPlayer.replace({ uri });
        } else {
          // Audio already loaded — if it finished, seek to beginning
          if (
            ttsPlayer.duration > 0 &&
            ttsPlayer.currentTime >= ttsPlayer.duration - 0.1
          ) {
            ttsPlayer.seekTo(0);
          }
        }
        await ttsPlayer.play();
        setIsSpeaking(true);
      }
    } catch (e: any) {
      console.error("Audio playback error:", e);
      setTtsError(e?.message ?? "Failed to play audio.");
    }
  }, [displayText, isSpeaking, ttsPlayer]);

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
    let interval: number | undefined;
    if (isRecording) {
      setRecordingDuration(0);
      interval = setInterval(() => {
        setRecordingDuration((prev) => prev + 1);
      }, 1000);
    } else {
      setRecordingDuration(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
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
        setTtsProgress(0);
        setIsTtsPlaying(false);
        // When playback completes, update isSpeaking
        if (!ttsPlayer.playing && isSpeaking) {
          setIsSpeaking(false);
        }
      }
    }, 100);
    return () => clearInterval(interval);
  }, [ttsPlayer, isSpeaking]);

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
      currentAudioUri.current = null;
      await startRecording();
    } else {
      await stopRecording();
    }
  };

  const handleReSpeak = async () => {
    pendingAudioUri.current = null;
    pendingAudioText.current = null;
    currentAudioUri.current = null;
    setDisplayText("");
    await startRecording();
  };

  const handleConfirm = async () => {
    // Show star rating modal instead of immediately confirming
    if (audioUri && displayText) {
      setPendingRecording({
        audioUri: audioUri,
        transcription: displayText.trim(),
      });
      setShowRatingModal(true);
      setSelectedRating(0);
    }
  };

  const saveRatedRecording = useCallback(
    async (rating: number) => {
      if (!pendingRecording || rating === 0) {
        Alert.alert("Rating Required", "Please select a star rating (1-5)");
        return;
      }

      try {
        const newRecording: VoiceRecording = {
          id: Date.now().toString(),
          audioUri: pendingRecording.audioUri,
          transcription: pendingRecording.transcription,
          rating,
          timestamp: Date.now(),
          date: new Date().toLocaleString(),
        };

        // Get existing recordings from AsyncStorage
        const existingData = await AsyncStorage.getItem(VOICE_RECORDINGS_KEY);
        const recordings: VoiceRecording[] = existingData
          ? JSON.parse(existingData)
          : [];

        // Add new recording
        recordings.unshift(newRecording);

        // Save updated list
        await AsyncStorage.setItem(
          VOICE_RECORDINGS_KEY,
          JSON.stringify(recordings),
        );

        // Close modal and reset
        setShowRatingModal(false);
        setPendingRecording(null);
        setSelectedRating(0);

        // Reset screen state
        setDisplayText("");
        setScreenState("idle");
        setTtsError(null);
        currentAudioUri.current = null;

        // Reload recordings in drawer
        await loadRecordings();

        Alert.alert(
          "Recording Saved!",
          `Your recording has been saved to your Voice Practice page with a ${rating} ⭐ rating!`,
        );
      } catch (error) {
        console.error("Error saving recording:", error);
        Alert.alert("Error", "Failed to save recording. Please try again.");
      }
    },
    [pendingRecording],
  );

  const getRatingFeedback = (rating: number): string => {
    switch (rating) {
      case 1:
        return "Keep practicing! You're building your foundation.";
      case 2:
        return "Good effort! Work on clarity and pace.";
      case 3:
        return "Nice work! Your pronunciation is improving.";
      case 4:
        return "Excellent! You're showing great improvement!";
      case 5:
        return "Perfect! Outstanding clarity and confidence!";
      default:
        return "Rate your recording (1-5 stars)";
    }
  };

  const handleTypeMode = () => {
    setDisplayText("");
    currentAudioUri.current = null;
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
                  <Text
                    style={[styles.tapLabel, isActive && styles.tapLabelActive]}
                  >
                    {isActive ? "tap to stop" : "tap to record"}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>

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
          {displayText.length > 0 && (
            <Text style={styles.wordCount}>
              {displayText.trim().split(/\s+/).filter(Boolean).length} words ·{" "}
              {displayText.length} chars
            </Text>
          )}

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
                  <Ionicons name="checkmark-circle" size={20} color="white" />
                  <Text style={styles.reviewBtnText}>{t("comm_confirm")}</Text>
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
          {ttsError && <Text style={styles.errorText}>{ttsError}</Text>}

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
            isPreparing && styles.playAudioDisabled,
          ]}
          activeOpacity={0.8}
          onPress={handlePlayAudio}
          disabled={!displayText || isPreparing}
        >
          {isPreparing ? (
            <>
              <ActivityIndicator color="white" size="small" />
              <Text style={styles.playAudioText}>{t("comm_preparing")}</Text>
            </>
          ) : (
            <>
              <Ionicons
                name={isSpeaking ? "pause" : "volume-high"}
                size={22}
                color="white"
              />
              <Text style={styles.playAudioText}>
                {isSpeaking ? t("comm_pause") : t("comm_play")}
              </Text>
            </>
          )}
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

      {/* Quick Phrases & Recordings Drawer */}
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

          {/* Tabs */}
          <View style={styles.drawerTabs}>
            <TouchableOpacity
              style={[
                styles.drawerTab,
                drawerTab === "phrases" && styles.drawerTabActive,
              ]}
              onPress={() => setDrawerTab("phrases")}
            >
              <Text
                style={[
                  styles.drawerTabText,
                  drawerTab === "phrases" && styles.drawerTabTextActive,
                ]}
              >
                Phrases
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.drawerTab,
                drawerTab === "recordings" && styles.drawerTabActive,
              ]}
              onPress={() => setDrawerTab("recordings")}
            >
              <Text
                style={[
                  styles.drawerTabText,
                  drawerTab === "recordings" && styles.drawerTabTextActive,
                ]}
              >
                Recordings
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            contentContainerStyle={styles.drawerList}
            showsVerticalScrollIndicator={false}
          >
            {drawerTab === "phrases" ? (
              phrases.length === 0 ? (
                <View style={styles.emptyState}>
                  <Ionicons
                    name="chatbubble-ellipses-outline"
                    size={48}
                    color="#CBD5E1"
                  />
                  <Text style={styles.emptyText}>{t("comm_no_phrases")}</Text>
                  <Text style={styles.emptySubText}>
                    {t("comm_no_phrases_sub")}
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
                        <Text style={styles.phrasePlayText}>
                          {t("comm_play_btn")}
                        </Text>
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
              )
            ) : recordings.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons
                  name="mic-outline"
                  size={48}
                  color="#CBD5E1"
                />
                <Text style={styles.emptyText}>No Recordings</Text>
                <Text style={styles.emptySubText}>
                  Save recordings from the Voice Practice page to see them here.
                </Text>
              </View>
            ) : (
              recordings.map((recording) => (
                <View key={recording.id} style={styles.recordingCard}>
                  <View style={styles.recordingHeader}>
                    <Text style={styles.recordingDate}>{recording.date}</Text>
                    <View style={styles.ratingStars}>
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Ionicons
                          key={i}
                          name={i < recording.rating ? "star" : "star-outline"}
                          size={14}
                          color={i < recording.rating ? "#F59E0B" : "#D1D5DB"}
                        />
                      ))}
                    </View>
                  </View>
                  <Text style={styles.recordingText} numberOfLines={2}>
                    {recording.transcription}
                  </Text>
                  <View style={styles.phraseActions}>
                    <TouchableOpacity
                      style={styles.phrasePlayBtn}
                      onPress={() => router.push("/(app)/practice/voice" as any)}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="open" size={16} color="white" />
                      <Text style={styles.phrasePlayText}>View</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </ScrollView>
        </SafeAreaView>
      </Animated.View>

      {/* Star Rating Modal */}
      <Modal
        visible={showRatingModal}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (showRatingModal) setShowRatingModal(false);
        }}
      >
        <View style={styles.ratingModalOverlay}>
          <View style={styles.ratingModalContent}>
            {/* Close Button */}
            <TouchableOpacity
              style={styles.ratingCloseBtn}
              onPress={() => setShowRatingModal(false)}
            >
              <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>

            {/* Title */}
            <Text style={styles.ratingTitle}>How was your recording?</Text>

            {/* Stars */}
            <View style={styles.starsContainer}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity
                  key={star}
                  onPress={() => setSelectedRating(star)}
                  style={styles.starButton}
                >
                  <Ionicons
                    name={selectedRating >= star ? "star" : "star-outline"}
                    size={40}
                    color={selectedRating >= star ? "#F59E0B" : "#D1D5DB"}
                  />
                </TouchableOpacity>
              ))}
            </View>

            {/* Feedback Message */}
            {selectedRating > 0 && (
              <View style={styles.feedbackContainer}>
                <Text style={styles.feedbackText}>
                  {getRatingFeedback(selectedRating)}
                </Text>
              </View>
            )}

            {/* Save Button */}
            <TouchableOpacity
              style={[
                styles.ratingConfirmBtn,
                selectedRating === 0 && styles.ratingConfirmBtnDisabled,
              ]}
              onPress={() => saveRatedRecording(selectedRating)}
              disabled={selectedRating === 0}
            >
              <Text style={styles.ratingConfirmBtnText}>Save & Continue</Text>
            </TouchableOpacity>

            {/* Info Text */}
            <Text style={styles.ratingInfoText}>
              This rating will help track your progress on the Voice Practice
              page
            </Text>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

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
      web: { boxShadow: "0px 4px 12px rgba(14, 165, 233, 0.25)" },
    }),
  },
  body: {
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 30,
    paddingBottom: 16,
  },

  // Star Rating Modal Styles
  ratingModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  ratingModalContent: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
    alignItems: "center",
  },
  ratingCloseBtn: {
    position: "absolute",
    top: spacing.md,
    right: spacing.md,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
  },
  ratingTitle: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: colors.text,
    marginTop: spacing.md,
    marginBottom: spacing.lg,
  },
  starsContainer: {
    flexDirection: "row",
    justifyContent: "center",
    gap: spacing.md,
    marginVertical: spacing.lg,
  },
  starButton: {
    width: 50,
    height: 50,
    justifyContent: "center",
    alignItems: "center",
  },
  feedbackContainer: {
    marginVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: "#EFF6FF",
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
  },
  feedbackText: {
    fontSize: typography.sizes.sm,
    color: colors.text,
    fontWeight: typography.weights.semibold,
    textAlign: "center",
  },
  ratingConfirmBtn: {
    width: "100%",
    paddingVertical: spacing.md,
    backgroundColor: colors.primary,
    borderRadius: 12,
    alignItems: "center",
    marginVertical: spacing.md,
  },
  ratingConfirmBtnDisabled: {
    backgroundColor: "#D1D5DB",
  },
  ratingConfirmBtnText: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.white,
  },
  ratingInfoText: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    textAlign: "center",
    marginTop: spacing.sm,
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
  preparingHint: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 10,
    fontStyle: "italic",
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
  wordCount: {
    fontSize: 11,
    color: "#94A3B8",
    alignSelf: "flex-end",
    marginTop: -12,
    marginBottom: 8,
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
  drawerTabs: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  drawerTab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: "center",
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  drawerTabActive: {
    borderBottomColor: "#0EA5E9",
  },
  drawerTabText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#94A3B8",
  },
  drawerTabTextActive: {
    color: "#0EA5E9",
  },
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
  recordingCard: {
    backgroundColor: "#F8FAFC",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  recordingHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  recordingDate: {
    fontSize: 12,
    color: "#94A3B8",
    fontWeight: "600",
  },
  ratingStars: {
    flexDirection: "row",
    gap: 2,
  },
  recordingText: {
    fontSize: 13,
    color: "#1E293B",
    lineHeight: 18,
    marginBottom: 10,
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
