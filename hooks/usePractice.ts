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
import { recordingsRepository } from "../services/recordings.repository";
import { sessionsRepository } from "../services/sessions.repository";
import type { RecordingSource } from "../types/recordings.types";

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

  // Load content based on current language — instant, no network
  useEffect(() => {
    setItems(CONTENT[lang][contentType]);
    setIsLoadingContent(false);
    setCurrentIndex(0);
    setScore(null);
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
    const recordingSource: RecordingSource =
      contentType === "sounds"
        ? "practice_sound"
        : contentType === "words"
          ? "practice_word"
          : "practice_sentence";

    scoreAttempt(audioUri, current.text, lang)
      .then((result) => {
        const scored = { ...result, weak_sounds: result.weak_sounds ?? [] };
        setScore(scored);
        sessionsRepository.save({
          type: contentType,
          reference: current.text,
          transcription: scored.transcription,
          pronunciation: scored.pronunciation,
          fluency: scored.fluency,
          overall: scored.overall,
          weak_sounds: scored.weak_sounds,
        }).catch(() => {});
        recordingsRepository
          .save({
            audioUri,
            transcription: scored.transcription,
            referenceText: current.text,
            source: recordingSource,
            language: lang === "LG" ? "lug" : "en",
            pronunciation: scored.pronunciation,
            fluency: scored.fluency,
            overallLabel: scored.overall,
            weakSounds: scored.weak_sounds,
          })
          .catch((err) =>
            console.warn("Failed to archive practice recording:", err),
          );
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
