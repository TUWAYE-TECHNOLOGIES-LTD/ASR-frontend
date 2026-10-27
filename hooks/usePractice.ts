import { captureAccount } from "../services/account-storage";
import { useState, useEffect, useCallback, useRef } from "react";
import {
  scoreAttempt,
  ScoreResult,
  PracticeItem,
} from "../services/scoring.service";
import { useLang } from "../contexts/LanguageContext";
import { useAudioRecorder } from "./useAudioRecorder";
import { newAttemptId, savePracticeAttempt } from '../services/practice-attempts.repository';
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
  const { isRecording, audioUri, recordingNotice, startRecording, stopRecording } =
    useAudioRecorder();

  const [items, setItems] = useState<PracticeItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoadingContent, setIsLoadingContent] = useState(true);

  const [isScoring, setIsScoring] = useState(false);
  const [score, setScore] = useState<ScoreResult | null>(null);
  const [scoreError, setScoreError] = useState<string | null>(null);

  const current = items[currentIndex] ?? null;
  const attemptRef = useRef<{
    account: ReturnType<typeof captureAccount>; id: string; reference: string;
    language: string; exercise: 'sound' | 'word' | 'sentence'; startedAt: number;
  } | null>(null);
  const processedUri = useRef<string | null>(null);
  const scoringController = useRef<AbortController | null>(null);
  useEffect(() => { setScore(null); setScoreError(null); setIsScoring(false); }, [lang, current?.id]);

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
      } catch {
        // ignore cleanup errors if already closed
      }
    };
  }, [contentType, lang]);

  // Optional prefetch is capped at the current public exercise and cancelled on change.
  useEffect(() => {
    if (!items.length) return;
    const upcoming = [
      items[currentIndex],
    ]
      .filter(Boolean)
      .map((item: any) => {
        if (item.speechText || item.speech_text) return item.speechText || item.speech_text;
        const raw = item.text || item.display || "";
        return raw.replace(/[/]/g, "").trim();
      });

    return prefetchBatch(upcoming, lang);
  }, [items, currentIndex, lang]);



  // Toggle recording
  const toggleRecording = useCallback(async () => {
    try {
    if (isRecording) {
      await stopRecording();
    } else {
      if (!current) return;
      scoringController.current?.abort();
      attemptRef.current = { account: captureAccount(), id: newAttemptId(), reference: current.text,
        language: lang, exercise: contentType.slice(0, -1) as 'sound' | 'word' | 'sentence', startedAt: Date.now() };
      setScore(null);
      setScoreError(null);
      await startRecording();
    }
    } catch (failure) { setScoreError(failure instanceof Error ? failure.message : 'Recording could not start. Please retry.'); }
  }, [isRecording, startRecording, stopRecording, current, lang, contentType]);

  // Score when recording stops
  useEffect(() => {
    const attempt = attemptRef.current;
    if (!audioUri || !attempt || processedUri.current === audioUri) return;
    processedUri.current = audioUri;
    if (attempt.reference !== current?.text || attempt.language !== lang) { setIsScoring(false); return; }
    const { account } = attempt;
    const controller = new AbortController();
    scoringController.current = controller;
    const stoppedAt = Date.now();
    let cancelled = false;
    setIsScoring(true);
    setScoreError(null);
    scoreAttempt(audioUri, attempt.reference, attempt.language, controller.signal)
      .then(async (result) => {
        if (cancelled) return;
        account.assertCurrent();
        const scored = { ...result, weak_sounds: result.weak_sounds ?? [] };
        await savePracticeAttempt({ schemaVersion: 1, id: attempt.id, ownerId: account.owner,
          activity: 'practice', exercise: attempt.exercise, reference: attempt.reference,
          transcription: scored.transcription, language: attempt.language, createdAt: attempt.startedAt,
          durationSeconds: Math.max(0, (stoppedAt - attempt.startedAt) / 1000), completed: true,
          measurement: { version: scored.score_version ?? 'legacy-unversioned',
            kind: scored.measurement === 'experimental_transcript_match' ? 'transcript_match' : 'legacy_unversioned',
            value: scored.transcript_accuracy ?? null, fluencyMeasured: scored.fluency_measured === true },
          weakSounds: scored.weak_sounds });
        if (!cancelled) { account.assertCurrent(); setScore(scored); }
      })
      .catch(async (e) => {
        if (cancelled) return;
        try { account.assertCurrent(); } catch { return; }
        try {
          await savePracticeAttempt({ schemaVersion: 1, id: attempt.id, ownerId: account.owner,
            activity: 'practice', exercise: attempt.exercise, reference: attempt.reference,
            transcription: '', language: attempt.language, createdAt: attempt.startedAt,
            durationSeconds: Math.max(0, (stoppedAt-attempt.startedAt)/1000), completed: false,
            measurement: { version: 'unscored-v1', kind: 'unscored', value: null, fluencyMeasured: false }, weakSounds: [] });
        } catch {
          if (!cancelled) setScoreError('Your attempt could not be saved. Please retry.');
          return;
        }
        if (cancelled) return;
        setScoreError(e?.message ?? "Scoring failed. Please try again.");
      })
      .finally(() => { if (!cancelled) setIsScoring(false); });
    return () => { cancelled = true; controller.abort(); };
  }, [audioUri, current?.id, current?.text, lang]);

  const next = useCallback(() => {
    scoringController.current?.abort();
    setIsScoring(false);
    setScore(null);
    setScoreError(null);
    setCurrentIndex((i) => (i + 1) % Math.max(items.length, 1));
  }, [items.length]);

  const prev = useCallback(() => {
    scoringController.current?.abort();
    setIsScoring(false);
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
    recordingNotice,
    isScoring,
    score,
    scoreError,
    toggleRecording,
    next,
    prev,
  };
}
