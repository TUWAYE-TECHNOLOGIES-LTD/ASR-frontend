import { useState, useEffect, useCallback } from "react";
import { setAudioModeAsync } from "expo-audio";
import * as Speech from "expo-speech";
import {
  scoreAttempt,
  ScoreResult,
  PracticeItem,
} from "../services/scoring.service";
import { useLang } from "../contexts/LanguageContext";
import { useAudioRecorder } from "./useAudioRecorder";
import { saveSession } from "../utils/sessions";
import { supabase } from "../services/supabase";
import AsyncStorage from "@react-native-async-storage/async-storage";

const CONTENT = {
  EN: {
    sounds: [
      { id: "s1", text: "a", display: "/a/", hint: "Like 'a' in 'father'" },
      { id: "s2", text: "e", display: "/e/", hint: "Like 'e' in 'bed'" },
      { id: "s3", text: "i", display: "/i/", hint: "Like 'ee' in 'see'" },
      { id: "s4", text: "o", display: "/o/", hint: "Like 'o' in 'go'" },
      { id: "s5", text: "s", display: "/s/", hint: "Like 's' in 'sun'" },
      { id: "s6", text: "th", display: "/th/", hint: "Like 'th' in 'the'" },
      { id: "s7", text: "r", display: "/r/", hint: "Like 'r' in 'run'" },
    ],
    words: [
      { id: "w1", text: "hello", translation: "A greeting" },
      { id: "w2", text: "thank you", translation: "Expressing gratitude" },
      { id: "w3", text: "water", translation: "H2O" },
      { id: "w4", text: "family", translation: "Your relatives" },
      { id: "w5", text: "hospital", translation: "Medical facility" },
      { id: "w6", text: "beautiful", translation: "Pleasing to the eye" },
      { id: "w7", text: "together", translation: "As one" },
      { id: "w8", text: "strength", translation: "Power" },
    ],
    sentences: [
      {
        id: "sen1",
        text: "How are you? I am fine, thank you.",
        translation: "",
      },
      { id: "sen2", text: "My name is Tuwaye.", translation: "" },
      { id: "sen3", text: "I love you very much.", translation: "" },
      { id: "sen4", text: "Please help me.", translation: "" },
      { id: "sen5", text: "All people have strength.", translation: "" },
    ],
  },
  LG: {
    sounds: [
      { id: "s1", text: "a", display: "/a/", hint: "Ng'omu 'father'" },
      { id: "s2", text: "e", display: "/e/", hint: "Ng'omu 'bed'" },
      { id: "s3", text: "i", display: "/i/", hint: "Ng'omu 'see'" },
      { id: "s4", text: "o", display: "/o/", hint: "Ng'omu 'go'" },
      { id: "s5", text: "u", display: "/u/", hint: "Ng'omu 'food'" },
      { id: "s6", text: "ng", display: "/ng/", hint: "Eddoboozi ly'okunywa" },
      { id: "s7", text: "ny", display: "/ny/", hint: "Ng'omu 'canyon'" },
    ],
    words: [
      { id: "w1", text: "oli otya", translation: "Oli otya?" },
      { id: "w2", text: "webale", translation: "Webale" },
      { id: "w3", text: "ndi bulungi", translation: "Ndi bulungi" },
      { id: "w4", text: "amazima", translation: "Amazima" },
      { id: "w5", text: "omwana", translation: "Omwana" },
      { id: "w6", text: "ekitabo", translation: "Ekitabo" },
      { id: "w7", text: "omukwano", translation: "Omukwano" },
      { id: "w8", text: "amaanyi", translation: "Amaanyi" },
    ],
    sentences: [
      {
        id: "sen1",
        text: "Oli otya? Ndi bulungi, webale.",
        translation: "How are you? I am fine, thank you.",
      },
      {
        id: "sen2",
        text: "Erinnya lyange nze Tuwaye.",
        translation: "My name is Tuwaye.",
      },
      {
        id: "sen3",
        text: "Nkwagala nnyo.",
        translation: "I love you very much.",
      },
      {
        id: "sen4",
        text: "Nsaba omukisa.",
        translation: "I ask for a blessing.",
      },
      {
        id: "sen5",
        text: "Abantu bonna balina amaanyi.",
        translation: "All people have strength.",
      },
    ],
  },
};

export function usePractice(contentType: "sounds" | "words" | "sentences") {
  const { lang } = useLang();
  const { isRecording, audioUri, startRecording, stopRecording } =
    useAudioRecorder();

  const [items, setItems] = useState<PracticeItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoadingContent, setIsLoadingContent] = useState(true);

  const [isPlayingRef, setIsPlayingRef] = useState(false);
  const [isScoring, setIsScoring] = useState(false);
  const [score, setScore] = useState<ScoreResult | null>(null);
  const [scoreError, setScoreError] = useState<string | null>(null);

  const current = items[currentIndex] ?? null;

  // Load content based on current language
  useEffect(() => {
    let isMounted = true;
    
    async function loadContent(silent = false) {
      if (!silent) setIsLoadingContent(true);
      const cacheKey = `@practice_items_${lang}_${contentType}`;
      
      try {
        // 1. Try to fetch fresh data from Supabase
        const { data, error } = await supabase
          .from("practice_items")
          .select("*")
          .eq("type", contentType)
          .eq("language", lang)
          .eq("is_active", true)
          .order("sort_order", { ascending: true });

        if (error) throw error;

        if (data && data.length > 0) {
          if (isMounted) setItems(data);
          // Update cache
          await AsyncStorage.setItem(cacheKey, JSON.stringify(data));
          return;
        }
      } catch (e) {
        console.warn("Failed to fetch practice items from Supabase, falling back to cache:", e);
      }

      // 2. Fallback to AsyncStorage cache
      try {
        const cached = await AsyncStorage.getItem(cacheKey);
        if (cached && isMounted) {
          const parsed = JSON.parse(cached);
          if (parsed && parsed.length > 0) {
            setItems(parsed);
            return;
          }
        }
      } catch (e) {
        console.warn("Failed to read practice items cache:", e);
      }

      // 3. Ultimate fallback to hardcoded content
      if (isMounted) {
        setItems(CONTENT[lang as keyof typeof CONTENT][contentType]);
      }
    }

    loadContent().finally(() => {
      if (isMounted) {
        setIsLoadingContent(false);
        setCurrentIndex(0);
        setScore(null);
      }
    });

    // Subscribe to realtime changes
    const subscription = supabase
      .channel(`practice_items_${contentType}_${lang}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "practice_items" }, () => {
        if (isMounted) {
          console.log("Realtime update received. Silently reloading practice items...");
          loadContent(true);
        }
      })
      .subscribe();

    return () => {
      isMounted = false;
      supabase.removeChannel(subscription);
    };
  }, [contentType, lang]);

  // Play reference audio — use device Speech for all practice content (instant, no network)
  const playReference = useCallback(async () => {
    if (!current || isPlayingRef) return;
    try {
      setIsPlayingRef(true);
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
      });
      Speech.speak(current.text, {
        language: "en",
        rate: contentType === "sentences" ? 0.8 : 0.7,
        onDone: () => setIsPlayingRef(false),
        onError: () => setIsPlayingRef(false),
      });
    } catch (e) {
      console.error("Reference playback error:", e);
      setIsPlayingRef(false);
    }
  }, [current, isPlayingRef, contentType]);

  // Toggle recording
  const toggleRecording = useCallback(async () => {
    if (isRecording) {
      await stopRecording();
    } else {
      setScore(null);
      setScoreError(null);
      await startRecording();
    }
  }, [isRecording, startRecording, stopRecording]);

  // Score when recording stops
  useEffect(() => {
    if (!audioUri || !current) return;
    setIsScoring(true);
    setScoreError(null);
    scoreAttempt(audioUri, current.text, lang)
      .then((result) => {
        const scored = { ...result, weak_sounds: result.weak_sounds ?? [] };
        setScore(scored);
        // Save to sessions for therapy dashboard
        saveSession({
          type: contentType,
          reference: current.text,
          transcription: scored.transcription,
          pronunciation: scored.pronunciation,
          fluency: scored.fluency,
          overall: scored.overall,
          weak_sounds: scored.weak_sounds,
        }).catch(() => {});
      })
      .catch((e) => {
        setScoreError(e?.message ?? "Scoring failed. Please try again.");
      })
      .finally(() => setIsScoring(false));
  }, [audioUri]);

  const next = useCallback(() => {
    setScore(null);
    setScoreError(null);
    setCurrentIndex((i) => (i + 1) % Math.max(items.length, 1));
  }, [items.length]);

  const prev = useCallback(() => {
    setScore(null);
    setScoreError(null);
    setCurrentIndex((i) => (i - 1 + items.length) % Math.max(items.length, 1));
  }, [items.length]);

  return {
    current,
    items,
    currentIndex,
    isLoadingContent,
    isRecording,
    isPlayingRef,
    isScoring,
    score,
    scoreError,
    playReference,
    toggleRecording,
    next,
    prev,
  };
}
