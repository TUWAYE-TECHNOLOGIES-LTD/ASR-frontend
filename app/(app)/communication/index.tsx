import { accountStorage } from '../../../services/account-storage';
import { Ionicons } from "@expo/vector-icons";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useContext, useEffect, useRef, useState } from "react";
import { LearningProfileContext } from '../../../src/features/learning/components/ExperienceBoundary';
import {
  ActivityIndicator,
  AppState,
  Alert,
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  Switch,
  TouchableOpacity,
  TouchableWithoutFeedback,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useASR } from "../../../hooks/useASR";
import { useAudioRecorder } from "../../../hooks/useAudioRecorder";
import { useRealtimeTranscription } from "../../../hooks/useRealtimeTranscription";
import { speakText as playSpeech, stopSpeech } from '../../../utils/tts';
import { SPEECH_POLICY } from '../../../services/speech-policy';
import { translateText } from "../../../services/translation.service";
import { useLang, langToBackend } from "../../../contexts/LanguageContext";
import { LanguageDropdownModal } from "../../../components/LanguageDropdownModal";
import { saveRating } from "../../../utils/ratings";
import { recordingsRepository } from "../../../services/recordings.repository";
import { saveSession } from "../../../utils/therapy-sessions";
import { cleanTranscription } from "../../../utils/text-cleanup";
import { FreemiumPaywall } from "../../../components/payment/FreemiumPaywall";
import PaymentModal from "../../../components/payment/PaymentModal";
import { useFreemium, FREE_PHRASE_LIMIT } from "../../../hooks/useFreemium";
import { formatUserFriendlyError } from "../../../utils/error-formatter";
import { SymbolBoard } from "../../../components/communication/SymbolBoard";

const PHRASES_KEY = "quick_phrases";
const VOICE_RECORDINGS_KEY = "voice_recordings";
const GREEN = "#3DC896";

type QuickPhrase = { id: string; text: string; savedAt: number };
type ScreenState = "idle" | "recording" | "processing" | "review" | "typing" | "symbols";

interface VoiceRecording {
  id: string;
  audioUri: string;
  transcription: string;
  rating: number;
  timestamp: number;
  date: string;
}

export default function CommunicationScreen() {
  const { width } = useWindowDimensions();
  const drawerWidth = Math.min(400, width * 0.78);
  const AsyncStorage = accountStorage();
  const router = useRouter();
  const {mode}=useLocalSearchParams<{mode?:string}>();
  const learner=useContext(LearningProfileContext);
  const preferredMode=mode??(learner?.intake?.status==='complete'?learner.intake.communication:'speech');
  const { t, lang } = useLang();
  const { hasFullAccess, canSavePhrase, status, reason, orgName, trialDaysLeft } = useFreemium();
  const lastLangRef = useRef(lang);
  const { isRecording, audioUri, recordingNotice, startRecording, stopRecording } =
    useAudioRecorder();
  const { isProcessing, result, error, processAudio, reset: resetASR } = useASR();
  const realtime = useRealtimeTranscription({
    isRecording,
    startRecording,
    stopRecording,
  });

  const [screenState, setScreenState] = useState<ScreenState>("idle");
  useEffect(()=>{
    if(preferredMode==='typing'){setScreenState('typing');setIsEditing(true);}
    else if(preferredMode==='symbols'){setScreenState('symbols');setIsEditing(false);}
  },[preferredMode]);
  const [displayText, setDisplayText] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [realtimeMode, setRealtimeMode] = useState(false);
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);
  const [translateEnabled, setTranslateEnabled] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [translatedText, setTranslatedText] = useState("");
  const [translationError, setTranslationError] = useState<string | null>(null);

  // TTS — only triggered by user tapping Play Audio or Confirm
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [ttsError, setTtsError] = useState<string | null>(null);

  const [isPlayingRecording, setIsPlayingRecording] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<"phrases" | "recordings">(
    "phrases",
  );
  const [phrases, setPhrases] = useState<QuickPhrase[]>([]);
  const [speechRating, setSpeechRating] = useState<number>(0);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [showPaywallModal, setShowPaywallModal] = useState(false);
  const [tempRating, setTempRating] = useState<number>(0);
  const sessionStartRef = useRef<number | null>(null);
  const skipNextBatchTranscriptionRef = useRef(false);

  const drawerAnim = useRef(new Animated.Value(-drawerWidth)).current;
  useEffect(() => { if (!drawerOpen) drawerAnim.setValue(-drawerWidth); }, [drawerAnim, drawerOpen, drawerWidth]);
  const backdropAnim = useRef(new Animated.Value(0)).current;
  const ring1 = useRef(new Animated.Value(1)).current;
  const ring2 = useRef(new Animated.Value(1)).current;
  const ringOpacity1 = useRef(new Animated.Value(0.5)).current;
  const ringOpacity2 = useRef(new Animated.Value(0.35)).current;
  const rippleAnim = useRef<Animated.CompositeAnimation | null>(null);

  // A source passed to useAudioPlayer recreates/releases the native player when
  // the recording URI changes. Keep one player and replace its source instead,
  // so focus cleanup never captures a player released during the next render.
  const player = useAudioPlayer(null);
  useEffect(() => {
    player.pause();
    // Android builds can reject replace(null), despite the JS type allowing it.
    // Pause when cleared; load a new source only once a recording exists.
    if (audioUri) player.replace({ uri: audioUri });
    setIsPlayingRecording(false);
  }, [audioUri, player]);

  // Drawer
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
        toValue: -drawerWidth,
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

  // Phrases
  const loadPhrases = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(PHRASES_KEY);
      setPhrases(raw ? JSON.parse(raw) : []);
    } catch { }
  }, []);

  const savePhrase = useCallback(
    async (text: string) => {
      if (!canSavePhrase(phrases.length)) {
        // Limit reached — paywall will show below
        return false;
      }
      const newPhrase: QuickPhrase = {
        id: Date.now().toString(),
        text: text.trim(),
        savedAt: Date.now(),
      };
      const updated = [newPhrase, ...phrases].slice(0, 20);
      setPhrases(updated);
      await AsyncStorage.setItem(PHRASES_KEY, JSON.stringify(updated));
      return true;
    },
    [phrases, canSavePhrase],
  );

  const deletePhrase = useCallback(
    async (id: string) => {
      const updated = phrases.filter((p) => p.id !== id);
      setPhrases(updated);
      await AsyncStorage.setItem(PHRASES_KEY, JSON.stringify(updated));
    },
    [phrases],
  );

  // One playback owner handles model audio, cache and cancellation; no device voice substitution.
  const speechRevision = useRef(0);
  const screenActive = useRef(true);
  const speakText = useCallback(async (text: string, language: "en" | "lug" | "sw" = langToBackend(lang)) => {
    const ticket = ++speechRevision.current;
    let completed = false;
    setTtsError(null); setIsLoadingAudio(true);
    await playSpeech(text,language,{
      scope:'private',
      onDone:() => { completed=true; if (ticket===speechRevision.current) { setIsSpeaking(false); setIsLoadingAudio(false); } },
      onError:error => { completed=true; if (ticket===speechRevision.current) setTtsError(error.message); },
    });
    if (ticket===speechRevision.current) { setIsLoadingAudio(false); setIsSpeaking(!completed); }
  },[lang]);
  useFocusEffect(useCallback(() => {
    screenActive.current=true;
    return () => {
      screenActive.current=false; speechRevision.current++; stopSpeech();
      // expo-audio owns release. On unmount its cleanup may run before ours;
      // pausing an already released player must not turn navigation into a crash.
      try { player.pause(); } catch { /* Native player is already disposed. */ }
    };
  },[player]));
  useEffect(() => { speechRevision.current++; stopSpeech(); setIsSpeaking(false); setIsLoadingAudio(false); },[lang]);
  const playbackStatus = useAudioPlayerStatus(player);
  useEffect(() => { if (!playbackStatus.playing) setIsPlayingRecording(false); },[playbackStatus.playing]);
  // Ripple animation
  useEffect(() => {
    if (isRecording) {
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
        ]),
      );
      rippleAnim.current.start();
    } else {
      rippleAnim.current?.stop();
      ring1.setValue(1);
      ring2.setValue(1);
    }
    return () => rippleAnim.current?.stop();
  }, [isRecording]);

  useEffect(() => {
    loadPhrases();
  }, []);

  // Language toggle should apply to the NEXT message. If the user switches language
  // mid-draft, clear the current draft to avoid mixing languages unintentionally.
  useEffect(() => {
    if (lastLangRef.current === lang) return;
    lastLangRef.current = lang;

    const resetDraft = async () => {
      try {
        if (realtimeMode) {
          const isRealtimeSessionActive =
            realtime.status === "connecting" ||
            realtime.status === "streaming" ||
            realtime.status === "finalizing" ||
            realtime.status === "ended";

          if (isRealtimeSessionActive) {
            skipNextBatchTranscriptionRef.current = true;
            await realtime.stopRealtime();
          }
        } else if (isRecording) {
          await stopRecording();
        }
      } catch {
        // Best-effort cleanup; draft reset below will still run.
      } finally {
        setDisplayText("");
        setTranslatedText("");
        setTranslationError(null);
        setIsTranslating(false);
        setTranslateEnabled(false);
        setIsEditing(false);
        setScreenState("idle");
        sessionStartRef.current = null;
      }
    };

    void resetDraft();
  }, [
    lang,
    isRecording,
    realtime.status,
    realtimeMode,
    stopRecording,
    realtime,
  ]);

  useEffect(() => {
    if (realtimeMode && realtime.finalTranscript) {
      setDisplayText(cleanTranscription(realtime.finalTranscript));
      setScreenState("review");
      setSpeechRating(0);
      setTempRating(0);
      return;
    }

    if (!realtimeMode && result) {
      setDisplayText(cleanTranscription(result));
      setScreenState("review");
      setSpeechRating(0);
      setTempRating(0);
      // Don't show rating modal here anymore - user must confirm first
    }
  }, [result, realtime.finalTranscript, realtimeMode]);

  useEffect(() => {
    if (realtimeMode && realtime.partialTranscript) {
      setDisplayText(cleanTranscription(realtime.partialTranscript));
    }
  }, [realtime.partialTranscript, realtimeMode]);

  useEffect(() => {
    if (realtimeMode) {
      if (realtime.status === "connecting") {
        // Connecting shouldn't look like active recording.
        setScreenState("idle");
      } else if (realtime.status === "streaming") {
        setScreenState("recording");
      } else if (
        realtime.status === "finalizing" ||
        realtime.status === "ended"
      ) {
        setScreenState("processing");
      } else if (realtime.status === "done") {
        setScreenState("review");
      } else if (realtime.status === "error") {
        setScreenState("idle");
      }
      return;
    }

    if (isProcessing) setScreenState("processing");
    else if (!isRecording && !result) setScreenState("idle");
  }, [isProcessing, realtime.status, realtimeMode]);

  useEffect(() => {
    if (!realtimeMode && isRecording) setScreenState("recording");
  }, [isRecording, realtimeMode]);

  useEffect(() => {
    if (!audioUri || realtimeMode) return;
    if (skipNextBatchTranscriptionRef.current) {
      skipNextBatchTranscriptionRef.current = false;
      return;
    }
    processAudio(audioUri);
  }, [audioUri, realtimeMode]);

  const sourceLanguage = langToBackend(lang);
  // Translation is only available between EN and LUG for now
  const translationAvailable = SPEECH_POLICY.translationEnabled && (lang === "EN" || lang === "LG");
  const targetLanguage: "en" | "lug" = lang === "LG" ? "en" : "lug";
  const translateLabel =
    lang === "LG" ? "Translate to English" : "Translate to Luganda";
  const sourceLanguageLabel =
    lang === "EN" ? "English" : lang === "LG" ? "Luganda" : "Kiswahili";
  const targetLanguageLabel = lang === "LG" ? "English" : "Luganda";
  const isShowingTranslation = translateEnabled && !!translatedText;
  const displayOutputText =
    translateEnabled && translatedText ? translatedText : displayText;

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    setTranslatedText('');

    if (!translateEnabled || !translationAvailable) {
      setIsTranslating(false);
      setTranslationError(null);
      setTranslatedText("");
      return;
    }

    const inputText = displayText.trim();
    if (!inputText) {
      setIsTranslating(false);
      setTranslationError(null);
      setTranslatedText("");
      return;
    }

    const runTranslation = async () => {
      try {
        setIsTranslating(true);
        setTranslationError(null);
        const translated = await translateText(
          inputText,
          sourceLanguage,
          targetLanguage,
          controller.signal,
        );
        if (cancelled) return;
        setTranslatedText(translated);
      } catch (err: any) {
        if (cancelled) return;
        setTranslatedText("");
        setTranslationError(
          err?.message ??
          "Translation is temporarily unavailable. Showing original transcript.",
        );
      } finally {
        if (!cancelled) {
          setIsTranslating(false);
        }
      }
    };

    const timer = setTimeout(() => { void runTranslation(); },SPEECH_POLICY.translationDebounceMs);
    return () => {
      cancelled = true;
      clearTimeout(timer); controller.abort();
    };
  }, [displayText, sourceLanguage, targetLanguage, translateEnabled, translationAvailable]);

  const isBlockedFromRecording = !hasFullAccess && (phrases.length >= FREE_PHRASE_LIMIT || reason === 'org_expired' || reason === 'individual_expired');

  const handleMicPress = async () => {
    stopSpeech(); player.pause();
    if (!isRecording) resetASR();
    if (!isRecording && isBlockedFromRecording) {
      setShowPaywallModal(true);
      return;
    }

    if (realtimeMode) {
      const isRealtimeSessionActive =
        realtime.status === "connecting" ||
        realtime.status === "streaming" ||
        realtime.status === "finalizing" ||
        realtime.status === "ended";

      if (!isRealtimeSessionActive) {
        setDisplayText("");
        setTtsError(null);
        setTranslationError(null);
        setTranslatedText("");
        setIsEditing(false);
        const started = await realtime.startRealtime({
          language: langToBackend(lang),
        });
        if (!screenActive.current || AppState.currentState !== 'active') return;
        if (!started) {
          setRealtimeMode(false);
          await startRecording();
          sessionStartRef.current = Date.now();
        } else {
          sessionStartRef.current = Date.now();
        }
      } else {
        skipNextBatchTranscriptionRef.current = true;
        await realtime.stopRealtime();
      }
      return;
    }

    if (!isRecording) {
      setDisplayText("");
      setTtsError(null);
      await startRecording();
      sessionStartRef.current = Date.now();
    } else {
      await stopRecording();
    }
  };

  const handleReSpeak = async () => {
    stopSpeech(); player.pause();
    setDisplayText("");
    setTtsError(null);
    setTranslationError(null);
    setTranslatedText("");
    setIsEditing(false);
    if (realtimeMode) {
      const isRealtimeSessionActive =
        realtime.status === "connecting" ||
        realtime.status === "streaming" ||
        realtime.status === "finalizing" ||
        realtime.status === "ended";

      if (isRealtimeSessionActive) {
        await realtime.stopRealtime();
      }
      const started = await realtime.startRealtime({
        language: langToBackend(lang),
      });
      if (!screenActive.current || AppState.currentState !== 'active') return;
      if (!started) {
        setRealtimeMode(false);
        await startRecording();
        sessionStartRef.current = Date.now();
      } else {
        sessionStartRef.current = Date.now();
      }
      return;
    }
    await startRecording();
    sessionStartRef.current = Date.now();
  };

  // Confirm = show rating modal to let user rate before saving
  const handleConfirm = async () => {
    setTempRating(0);
    setShowRatingModal(true);
  };

  const handleRatingSubmit = async () => {
    setSpeechRating(tempRating);
    setShowRatingModal(false);

    // Now save the phrase with the rating
    const text = (
      translateEnabled && translatedText ? translatedText : displayText
    ).trim();
    if (text) {
      await savePhrase(text);
      if (tempRating > 0) await saveRating(text, tempRating);

      const duration = sessionStartRef.current
        ? Math.max(1, Math.floor((Date.now() - sessionStartRef.current) / 1000))
        : 0;
      await saveSession({
        ownerId: AsyncStorage.owner,
        activity: 'communication',
        language: langToBackend(lang),
        exerciseType: "voice",
        exerciseName: "Let's Talk",
        date: new Date().toISOString(),
        duration,
        score: tempRating > 0 ? tempRating * 20 : 0,
        transcription: text,
        completed: true,
      });

      if (audioUri && !realtimeMode) {
        recordingsRepository
          .save({
            ownerId: AsyncStorage.owner,
            audioUri,
            transcription: displayText.trim(),
            source: "lets_talk",
            language: langToBackend(lang),
            durationSeconds: duration,
            rating: tempRating > 0 ? tempRating : undefined,
          })
          .catch((error) => {
            console.error("Error saving speech recording:", error);
          });
      }
    }
    setIsEditing(false);
    setDisplayText("");
    setTranslatedText("");
    setTranslationError(null);
    setScreenState("idle");
    setSpeechRating(0);
    sessionStartRef.current = null;
    if (text) speakText(text);
  };

  // Play Audio button = play current displayText via TTS
  const handlePlayAudio = async () => {
    const textForPlayback =
      translateEnabled && translatedText ? translatedText : displayText;
    if (!textForPlayback) return;
    const ttsLanguage = langToBackend(lang);
    if (isSpeaking) {
      stopSpeech();
      setIsSpeaking(false);
    } else {
      await speakText(textForPlayback, ttsLanguage);
    }
  };

  const handlePlayRecording = async () => {
    if (!audioUri) return;
    if (isPlayingRecording) {
      player.pause();
      setIsPlayingRecording(false);
    } else {
      player.seekTo(0);
      player.play();
      setIsPlayingRecording(true);
    }
  };

  const handleTypeMode = () => {
    setDisplayText("");
    setScreenState("typing");
    setIsEditing(true);
  };

  const activeError =
    translationError ??
    (realtimeMode && realtime.status === "error" ? realtime.error : error);
  const isRealtimeSessionActive =
    realtime.status === "streaming" ||
    realtime.status === "finalizing" ||
    realtime.status === "ended";

  const micSize = Math.min(180, width * 0.35);
  const isActive = realtimeMode
    ? realtime.status === "streaming"
    : screenState === "recording";
  const showReview = screenState === "review" || screenState === "typing";

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header aligned on single line */}
      <View style={styles.header}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <TouchableOpacity onPress={openDrawer} activeOpacity={0.7} hitSlop={8}>
            <Ionicons name="menu" color="#64748B" size={26} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.back()} activeOpacity={0.7} hitSlop={8}>
            <Ionicons name="chevron-back" color="#64748B" size={24} />
          </TouchableOpacity>
        </View>

        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle}>{t("comm_header") || "Let's Talk"}</Text>
          <Text style={styles.headerSub}>AAC & Assistive Speech</Text>
        </View>

        <LanguageDropdownModal />
      </View>

      {/* Dynamic Context-Aware Freemium / Paywall Banner */}
      {!hasFullAccess && (
        <FreemiumPaywall
          compact
          reason={reason}
          phrasesCount={phrases.length}
          maxPhrases={FREE_PHRASE_LIMIT}
          orgName={orgName}
          trialDaysLeft={trialDaysLeft}
        />
      )}

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.body}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Advanced Options Toggle */}
          <TouchableOpacity
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "flex-end",
              paddingHorizontal: 16,
              paddingVertical: 6,
            }}
            onPress={() => setShowAdvancedOptions(!showAdvancedOptions)}
            accessibilityLabel="Toggle advanced settings"
            accessibilityRole="button"
          >
            <Ionicons name="settings-outline" size={16} color="#64748B" />
            <Text style={{ fontSize: 12, fontWeight: "600", color: "#64748B", marginLeft: 4 }}>
              {showAdvancedOptions ? "Hide Settings" : "Advanced"}
            </Text>
          </TouchableOpacity>

          {showAdvancedOptions && (
            <View style={styles.realtimeRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.realtimeTitle}>Streaming Realtime Mode</Text>
              </View>
              <Switch
                value={realtimeMode}
                onValueChange={async (value) => {
                  if (!value && isRealtimeSessionActive) {
                    skipNextBatchTranscriptionRef.current = true;
                    await realtime.stopRealtime();
                  }
                  setRealtimeMode(value);
                  setDisplayText("");
                  setTranslatedText("");
                  setTranslationError(null);
                  setIsEditing(false);
                  setScreenState("idle");
                }}
                trackColor={{ false: "#E2E8F0", true: "#00A8E8" }}
                thumbColor={realtimeMode ? "#FFFFFF" : "#F1F5F9"}
                accessibilityLabel="Toggle streaming realtime transcription"
              />
            </View>
          )}

          {realtimeMode && (
            <View style={styles.liveCard}>
              <Text style={styles.liveCardLabel}>Realtime status</Text>
              <Text style={styles.liveCardStatus}>
                {realtime.status === "connecting" && "Connecting..."}
                {realtime.status === "streaming" && "Listening in realtime"}
                {realtime.status === "finalizing" && "Finalizing transcript..."}
                {realtime.status === "ended" && "Realtime recording ended"}
                {realtime.status === "done" && "Transcript ready"}
                {realtime.status === "error" && "Realtime error"}
                {realtime.status === "idle" && "Ready"}
              </Text>
            </View>
          )}

          {/* Mic */}
          <View style={[styles.micArea, { width: Math.min(320, width * 0.68), height: Math.min(320, width * 0.68) }]}>
            <Animated.View
              style={[
                styles.ring,
                styles.ring2,
                { width: Math.min(280, width * 0.58), height: Math.min(280, width * 0.58) },
                { transform: [{ scale: ring2 }], opacity: ringOpacity2 },
              ]}
            />
            <Animated.View
              style={[
                styles.ring,
                styles.ring1,
                { width: Math.min(220, width * 0.46), height: Math.min(220, width * 0.46) },
                { transform: [{ scale: ring1 }], opacity: ringOpacity1 },
              ]}
            />
            <TouchableOpacity
              activeOpacity={0.85}
              style={[
                styles.micButton,
                { width: micSize, height: micSize, borderRadius: micSize / 2 },
                isActive && styles.micButtonActive,
              ]}
              onPress={() => { void handleMicPress().catch(() => undefined); }}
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
                    {isActive ? t("comm_tap_stop") : t("comm_tap_record")}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          <Text style={styles.stateLabel}>
            {screenState === "idle" && t("comm_tap_mic")}
            {screenState === "recording" && t("comm_listening")}
            {screenState === "processing" &&
              (realtimeMode
                ? "Streaming transcription..."
                : t("comm_transcribing"))}
            {screenState === "review" && t("comm_review")}
            {screenState === "typing" && t("comm_type")}
            {screenState === "symbols" && "AAC Symbol Communication Board"}
          </Text>

          {screenState === "symbols" && (
            <SymbolBoard
              onComposeMessage={(text) => {
                setDisplayText(text);
                if (text) setScreenState("symbols");
              }}
            />
          )}

          {/* Feature status stays outside the user's message. */}
            <View style={styles.translateRow}>
              <Text style={styles.translateLabel}>{translateLabel}</Text>
              <View style={styles.translateControls}>
                {isTranslating && (
                  <ActivityIndicator size="small" color="#00A8E8" />
                )}
                {!translationAvailable && <Text style={styles.unavailableBadge} accessibilityLabel="Translation unavailable">Unavailable</Text>}
                <Switch
                  accessibilityLabel={translateLabel}
                  value={translateEnabled && translationAvailable}
                  disabled={!translationAvailable}
                  onValueChange={(value) => {
                    if (!translationAvailable) return;
                    setTranslateEnabled(value);
                    if (!value) {
                      setIsTranslating(false);
                      setTranslationError(null);
                      setTranslatedText("");
                    }
                  }}
                  trackColor={{ false: "#E2E8F0", true: "#29B6F6" }}
                  thumbColor={translateEnabled && translationAvailable ? "#FFFFFF" : "#F1F5F9"}
                />
              </View>
            </View>
            {translateEnabled && (
              <View style={styles.translationMetaRow}>
                <Text style={styles.translationMetaText}>
                  {isShowingTranslation
                    ? `Translated (${targetLanguageLabel})`
                    : `Original (${sourceLanguageLabel})`}
                </Text>
                <Text style={styles.translationMetaSubtext}>
                  {isTranslating
                    ? "Translating..."
                    : isShowingTranslation
                      ? "Translation ready"
                      : "Showing original transcript"}
                </Text>
              </View>
            )}
          {/* The transcript card contains only the message and its edit/play controls. */}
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
                  displayOutputText
                    ? styles.outputText
                    : styles.outputPlaceholder
                }
              >
                {displayOutputText || t("comm_placeholder")}
              </Text>
            )}
            <View style={styles.textCardActions}>
              {audioUri && !realtimeMode && screenState === "review" && (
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
          <Text accessibilityRole={recordingNotice ? 'alert' : undefined} style={styles.recordingHint}>
            {recordingNotice || 'Up to 29 seconds per recording'}
          </Text>
          {displayOutputText.length > 0 && (
            <Text style={styles.wordCount}>
              {displayOutputText.trim().split(/\s+/).filter(Boolean).length}{" "}
              words · {displayOutputText.length} chars
            </Text>
          )}

          {/* Review buttons — Confirm just saves and plays, Re-Speak re-records */}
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
                  onPress={() => { void handleReSpeak().catch(() => undefined); }}
                >
                  <Ionicons name="mic" size={20} color="white" />
                  <Text style={styles.reviewBtnText}>{t("comm_respeak")}</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {activeError && !isProcessing && (
            <Text style={styles.errorText}>{formatUserFriendlyError(activeError)}</Text>
          )}
          {ttsError && <Text style={styles.errorText}>{formatUserFriendlyError(ttsError)}</Text>}
          <View style={{ height: 20 }} />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Bottom bar */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.bottomIconBtn}
          onPress={handleTypeMode}
          activeOpacity={0.7}
          accessibilityLabel="Open Keyboard Type Mode"
          accessibilityRole="button"
        >
          <Ionicons name="keypad-outline" size={24} color={screenState === "typing" ? "#00A8E8" : "#64748B"} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.bottomIconBtn}
          onPress={() => setScreenState(screenState === "symbols" ? "idle" : "symbols")}
          activeOpacity={0.7}
          accessibilityLabel="Open Symbol Communication Board"
          accessibilityRole="button"
        >
          <Ionicons
            name="grid-outline"
            size={24}
            color={screenState === "symbols" ? "#00A8E8" : "#64748B"}
          />
        </TouchableOpacity>

        {/* Play Audio — loads TTS and plays, shows spinner while loading */}
        <TouchableOpacity
          style={[
            styles.playAudioBtn,
            !displayOutputText && styles.playAudioDisabled,
            isSpeaking && styles.playAudioPausing,
          ]}
          activeOpacity={0.8}
          onPress={handlePlayAudio}
          disabled={!displayOutputText || isLoadingAudio}
        >
          {isLoadingAudio ? (
            <ActivityIndicator color="white" size="small" />
          ) : (
            <Ionicons
              name={isSpeaking ? "pause" : "volume-high"}
              size={20}
              color="white"
            />
          )}
          <Text
            style={styles.playAudioText}
            numberOfLines={1}
            ellipsizeMode="tail"
            adjustsFontSizeToFit
            minimumFontScale={0.75}
          >
            {isLoadingAudio
              ? "..."
              : isSpeaking
                ? t("comm_pause")
                : t("comm_play")}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.callBtn}
          activeOpacity={0.8}
          onPress={() => router.push("/(app)/therapy/guardian" as any)}
          accessibilityLabel="Emergency Call Guardian"
          accessibilityRole="button"
        >
          <Ionicons name="call" color="white" size={22} />
        </TouchableOpacity>
      </View>

      {drawerOpen && (
        <TouchableWithoutFeedback onPress={closeDrawer}>
          <Animated.View style={[styles.backdrop, { opacity: backdropAnim }]} />
        </TouchableWithoutFeedback>
      )}

      <Animated.View
        style={[styles.drawer, { width: drawerWidth, transform: [{ translateX: drawerAnim }] }]}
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
            )}
          </ScrollView>
        </SafeAreaView>
      </Animated.View>

      {/* Rating Modal */}
      {showRatingModal && (
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { width: Math.min(420, width * 0.82) }]}>
            <Text style={styles.modalTitle}>{t("comm_rate_speech")}</Text>
            <Text style={styles.modalSub}>{t("comm_rate_sub")}</Text>
            <View style={styles.modalStars}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity
                  key={star}
                  onPress={() => setTempRating(star)}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name={star <= tempRating ? "star" : "star-outline"}
                    size={40}
                    color={star <= tempRating ? "#F59E0B" : "#CBD5E1"}
                  />
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity
              style={[
                styles.modalBtn,
                tempRating === 0 && styles.modalBtnDisabled,
              ]}
              onPress={() => { void handleRatingSubmit().catch(() => Alert.alert('Not saved', 'Your message activity could not be saved. Please retry.')); }}
              disabled={tempRating === 0}
              activeOpacity={0.8}
            >
              <Text style={styles.modalBtnText}>{t("comm_rate_done")}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Payment / Upgrade Modal */}
      <PaymentModal
        visible={showPaywallModal}
        onClose={() => setShowPaywallModal(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F9FF" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  headerTitleWrap: { alignItems: "center" },
  headerTitle: { fontSize: 18, fontWeight: "800", color: "#0F172A" },
  headerSub: { fontSize: 11, fontWeight: "600", color: "#64748B" },
  body: {
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 16,
    width: '100%',
    maxWidth: 900,
    alignSelf: 'center',
  },
  realtimeRow: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 18,
  },
  realtimeTitle: { fontSize: 14, fontWeight: "700", color: "#1E293B" },
  realtimeSubtitle: { fontSize: 11, color: "#64748B", marginTop: 2 },
  liveCard: {
    width: "100%",
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
    borderRadius: 16,
    padding: 16,
    marginBottom: 18,
  },
  liveCardLabel: { fontSize: 12, fontWeight: "800", color: "#1D4ED8" },
  liveCardText: {
    fontSize: 15,
    color: "#1E293B",
    marginTop: 8,
    lineHeight: 22,
  },
  liveCardStatus: {
    fontSize: 11,
    color: "#2563EB",
    marginTop: 10,
    fontWeight: "700",
  },
  tapLabel: {
    fontSize: 10,
    fontWeight: "600",
    color: GREEN,
    letterSpacing: 0.5,
    marginTop: 4,
    textAlign: "center",
  },
  tapLabelActive: { color: "#EF4444" },
  micArea: {
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 12,
  },
  ring: {
    position: "absolute",
    borderRadius: 999,
    backgroundColor: "transparent",
    borderWidth: 2,
    borderColor: GREEN,
  },
  ring1: {},
  ring2: {},
  micButton: {
    backgroundColor: "white",
    borderWidth: 2,
    borderColor: GREEN,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
    elevation: 6,
  },
  micButtonActive: { borderColor: "#EF4444" },
  stateLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#64748B",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    marginTop: 8,
    marginBottom: 20,
    textAlign: "center",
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
    elevation: 2,
  },
  translateRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  translateLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#475569",
  },
  unavailableBadge: { fontSize: 11, fontWeight: '600', color: '#64748B',
    backgroundColor: '#E2E8F0', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 8 },
  recordingHint: { fontSize: 11, lineHeight: 17, color: '#64748B', marginTop: -8, marginBottom: 8 },
  swBetaBadge: {
    backgroundColor: "#FFF7ED",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#FED7AA",
  },
  swBetaText: {
    fontSize: 11,
    color: "#C2410C",
    fontWeight: "600",
  },
  translateControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  translationMetaRow: {
    backgroundColor: "#F8FAFC",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 10,
  },
  translationMetaText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#334155",
  },
  translationMetaSubtext: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 2,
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
  ratingLabel: { fontSize: 13, color: "#64748B", marginBottom: 10 },
  starsRow: { flexDirection: "row", gap: 8, marginBottom: 16 },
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
  confirmBtn: { backgroundColor: GREEN, elevation: 4 },
  respeakBtn: { backgroundColor: "#F472B6", elevation: 4 },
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
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 8,
  },
  bottomIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#F1F5F9",
    justifyContent: "center",
    alignItems: "center",
  },
  playAudioBtn: {
    flex: 1,
    height: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#00A8E8",
    paddingHorizontal: 12,
    borderRadius: 24,
    shadowColor: "#00A8E8",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 4,
  },
  playAudioDisabled: {
    opacity: 0.45,
    shadowOpacity: 0,
    elevation: 0,
  },
  playAudioPausing: {
    backgroundColor: "#F59E0B",
    shadowColor: "#F59E0B",
  },
  playAudioText: {
    color: "white",
    fontWeight: "700",
    fontSize: 14,
    letterSpacing: 0.3,
    textTransform: "uppercase",
    textAlign: "center",
    flexShrink: 1,
  },
  callBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#3DC896",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#3DC896",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 4,
  },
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
    backgroundColor: "white",
    zIndex: 20,
    elevation: 16,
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
  // Rating modal
  modalOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 50,
  },
  modalBox: {
    backgroundColor: "white",
    borderRadius: 24,
    padding: 28,
    alignItems: "center",
    elevation: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1E293B",
    marginBottom: 6,
    textAlign: "center",
  },
  modalSub: {
    fontSize: 13,
    color: "#64748B",
    marginBottom: 24,
    textAlign: "center",
  },
  modalStars: { flexDirection: "row", gap: 10, marginBottom: 28 },
  modalBtn: {
    backgroundColor: GREEN,
    paddingHorizontal: 40,
    paddingVertical: 14,
    borderRadius: 14,
    width: "100%",
    alignItems: "center",
  },
  modalBtnDisabled: { opacity: 0.4 },
  modalBtnText: { color: "white", fontWeight: "700", fontSize: 16 },
});
