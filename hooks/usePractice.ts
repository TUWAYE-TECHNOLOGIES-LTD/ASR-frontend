import { useState, useEffect, useCallback } from "react";
import { setAudioModeAsync } from "expo-audio";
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
import { prefetchBatch } from "../utils/tts";

const CONTENT = {
  EN: {
    sounds: [
      { id: "s1", text: "a", display: "/a/", hint: "Like 'a' in 'father'", speechText: "ah" },
      { id: "s2", text: "e", display: "/e/", hint: "Like 'e' in 'bed'", speechText: "eh" },
      { id: "s3", text: "i", display: "/i/", hint: "Like 'ee' in 'see'", speechText: "ee" },
      { id: "s4", text: "o", display: "/o/", hint: "Like 'o' in 'go'", speechText: "oh" },
      { id: "s5", text: "u", display: "/u/", hint: "Like 'oo' in 'food'", speechText: "oo" },
      { id: "s6", text: "s", display: "/s/", hint: "Like 's' in 'sun'", speechText: "sss" },
      { id: "s7", text: "th", display: "/th/", hint: "Like 'th' in 'the'", speechText: "tha" },
      { id: "s8", text: "r", display: "/r/", hint: "Like 'r' in 'run'", speechText: "rah" },
    ],
    words: [
      { id: "w1", text: "hello", translation: "Greeting" },
      { id: "w2", text: "thank you", translation: "Expressing gratitude" },
      { id: "w3", text: "water", translation: "Life essential liquid" },
      { id: "w4", text: "family", translation: "Your relatives" },
      { id: "w5", text: "hospital", translation: "Medical facility" },
      { id: "w6", text: "beautiful", translation: "Pleasing to the eye" },
      { id: "w7", text: "together", translation: "As one" },
      { id: "w8", text: "strength", translation: "Power and courage" },
    ],
    sentences: [
      {
        id: "sen1",
        text: "How are you? I am fine, thank you.",
        translation: "Common everyday greeting",
      },
      { id: "sen2", text: "My name is Tuwaye.", translation: "Introducing yourself" },
      { id: "sen3", text: "I love you very much.", translation: "Expressing affection" },
      { id: "sen4", text: "Please help me.", translation: "Requesting assistance" },
      { id: "sen5", text: "All people have strength.", translation: "Encouraging statement" },
    ],
  },
  LG: {
    sounds: [
      { id: "s1", text: "a", display: "/a/", hint: "Ng'omu 'kitaffe' (father)", speechText: "a" },
      { id: "s2", text: "e", display: "/e/", hint: "Ng'omu 'ekitabo' (book)", speechText: "e" },
      { id: "s3", text: "i", display: "/i/", hint: "Ng'omu 'erinnya' (name)", speechText: "i" },
      { id: "s4", text: "o", display: "/o/", hint: "Ng'omu 'omwana' (child)", speechText: "o" },
      { id: "s5", text: "u", display: "/u/", hint: "Ng'omu 'enjuba' (sun)", speechText: "u" },
      { id: "s6", text: "ng'", display: "/ng'/", hint: "Eddoboozi ery'omu nnyindo (nasal sound)", speechText: "nga" },
      { id: "s7", text: "ny", display: "/ny/", hint: "Ng'omu 'nnyaanya' (tomato)", speechText: "nya" },
    ],
    words: [
      { id: "w1", text: "oli otya", translation: "How are you?" },
      { id: "w2", text: "webale", translation: "Thank you" },
      { id: "w3", text: "ndi bulungi", translation: "I am fine" },
      { id: "w4", text: "amazima", translation: "Truth / Honesty" },
      { id: "w5", text: "omwana", translation: "Child" },
      { id: "w6", text: "ekitabo", translation: "Book" },
      { id: "w7", text: "omukwano", translation: "Love / Friendship" },
      { id: "w8", text: "amaanyi", translation: "Strength / Power" },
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
        translation: "I ask for a blessing / permission.",
      },
      {
        id: "sen5",
        text: "Abantu bonna balina amaanyi.",
        translation: "All people have strength.",
      },
    ],
  },
  SW: {
    sounds: [
      { id: "s1", text: "a", display: "/a/", hint: "Kama 'a' katika 'baba'", speechText: "a" },
      { id: "s2", text: "e", display: "/e/", hint: "Kama 'e' katika 'elimu'", speechText: "e" },
      { id: "s3", text: "i", display: "/i/", hint: "Kama 'i' katika 'mimi'", speechText: "i" },
      { id: "s4", text: "o", display: "/o/", hint: "Kama 'o' katika 'moyo'", speechText: "o" },
      { id: "s5", text: "u", display: "/u/", hint: "Kama 'u' katika 'watu'", speechText: "u" },
      { id: "s6", text: "dh", display: "/dh/", hint: "Kama 'dh' katika 'dhahabu'", speechText: "dha" },
      { id: "s7", text: "sh", display: "/sh/", hint: "Kama 'sh' katika 'shule'", speechText: "sha" },
    ],
    words: [
      { id: "w1", text: "jambo", translation: "Hello / Greetings" },
      { id: "w2", text: "asante", translation: "Thank you" },
      { id: "w3", text: "maji", translation: "Water" },
      { id: "w4", text: "familia", translation: "Family" },
      { id: "w5", text: "hospitali", translation: "Hospital" },
      { id: "w6", text: "nzuri", translation: "Good / Beautiful" },
      { id: "w7", text: "pamoja", translation: "Together" },
      { id: "w8", text: "nguvu", translation: "Strength / Power" },
    ],
    sentences: [
      {
        id: "sen1",
        text: "Hujambo? Nipo vizuri, asante.",
        translation: "How are you? I am fine, thank you.",
      },
      {
        id: "sen2",
        text: "Jina langu ni Tuwaye.",
        translation: "My name is Tuwaye.",
      },
      {
        id: "sen3",
        text: "Nakupenda sana.",
        translation: "I love you very much.",
      },
      {
        id: "sen4",
        text: "Tafadhali nisaidie.",
        translation: "Please help me.",
      },
      {
        id: "sen5",
        text: "Watu wote wana nguvu.",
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
        const langContent = CONTENT[lang as keyof typeof CONTENT] || CONTENT.EN;
        setItems(langContent[contentType] || CONTENT.EN[contentType]);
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
    const channelId = `practice_${contentType}_${lang}_${Math.random().toString(36).substring(7)}`;
    const subscription = supabase
      .channel(channelId)
      .on("postgres_changes", { event: "*", schema: "public", table: "practice_items" }, () => {
        if (isMounted) {
          console.log("Realtime update received. Silently reloading practice items...");
          loadContent(true);
        }
      })
      .subscribe();

    return () => {
      isMounted = false;
      try {
        subscription.unsubscribe();
        supabase.removeChannel(subscription);
      } catch (err) {
        // ignore cleanup errors if already closed
      }
    };
  }, [contentType, lang]);

  // Pre-fetch TTS audio for current item and next 2 items in the background
  useEffect(() => {
    if (!items.length) return;
    const upcoming = [
      items[currentIndex],
      items[(currentIndex + 1) % items.length],
      items[(currentIndex + 2) % items.length],
    ]
      .filter(Boolean)
      .map((item: any) => {
        if (item.speechText || item.speech_text) return item.speechText || item.speech_text;
        const raw = item.text || item.display || "";
        return raw.replace(/[/]/g, "").trim();
      });

    prefetchBatch(upcoming, lang);
  }, [items, currentIndex, lang]);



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
          overall: String(scored.overall || ""),
          weak_sounds: scored.weak_sounds,
          language: lang,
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
    isScoring,
    score,
    scoreError,
    toggleRecording,
    next,
    prev,
  };
}
