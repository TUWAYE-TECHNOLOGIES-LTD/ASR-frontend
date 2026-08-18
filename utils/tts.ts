import AsyncStorage from "@react-native-async-storage/async-storage";
import { createAudioPlayer, setAudioModeAsync } from "expo-audio";
import * as FileSystem from "expo-file-system/legacy";
import * as Speech from "expo-speech";
import { synthesizeSpeech } from "../services/tts.service";

let activePlayer: ReturnType<typeof createAudioPlayer> | null = null;

const PERSISTENT_CACHE_KEY = "@persistent_tts_audio_cache_v1";

// In-memory cache map for synthesized audio URIs
// Key: `${backendLang}:${cleanText}` -> Promise<{ uri: string }>
const audioCacheMap = new Map<string, Promise<{ uri: string }>>();
let isDiskCacheHydrated = false;

/**
 * Hydrate the persistent disk audio cache on app startup.
 * Restores all previously synthesized audio files across app refreshes & restarts.
 */
async function hydrateDiskCache() {
  if (isDiskCacheHydrated) return;
  isDiskCacheHydrated = true;

  try {
    const raw = await AsyncStorage.getItem(PERSISTENT_CACHE_KEY);
    if (!raw) return;

    const diskMap: Record<string, string> = JSON.parse(raw);

    for (const [key, uri] of Object.entries(diskMap)) {
      if (uri && !audioCacheMap.has(key)) {
        // Verify the .wav file still exists on disk before restoring
        const info = await FileSystem.getInfoAsync(uri).catch(() => null);
        if (info && info.exists && info.size > 0) {
          audioCacheMap.set(key, Promise.resolve({ uri }));
        }
      }
    }
  } catch (err) {
    console.warn("[TTS Cache] Failed to hydrate persistent disk cache:", err);
  }
}

// Start disk cache hydration immediately on module load
hydrateDiskCache();

async function saveToDiskCache(key: string, uri: string) {
  try {
    const raw = await AsyncStorage.getItem(PERSISTENT_CACHE_KEY);
    const diskMap: Record<string, string> = raw ? JSON.parse(raw) : {};
    diskMap[key] = uri;
    await AsyncStorage.setItem(PERSISTENT_CACHE_KEY, JSON.stringify(diskMap));
  } catch (err) {
    console.warn("[TTS Cache] Failed to save to persistent disk cache:", err);
  }
}

function mapToBackendLanguage(lang: string): "en" | "lug" | "sw" {
  const code = (lang || "").toLowerCase().trim();
  if (code === "lg" || code === "lug" || code === "luganda") return "lug";
  if (code === "sw" || code === "swa" || code === "kiswahili" || code === "swahili") return "sw";
  return "en";
}

function getCacheKey(text: string, lang: string): string {
  const backendLang = mapToBackendLanguage(lang);
  const clean = text.trim().toLowerCase();
  return `${backendLang}:${clean}`;
}

export function isSinglePhoneme(text: string): boolean {
  const clean = text.replace(/[/]/g, "").trim();
  return clean.length <= 3 && !clean.includes(" ");
}

/**
 * Pre-fetches AI voice audio for a text string in the background.
 * Skips single letter phonemes which use instant device speech synthesis.
 */
export function prefetchSpeech(text: string, lang: string): void {
  const trimmed = text.trim();
  if (!trimmed || isSinglePhoneme(trimmed)) return;

  const key = getCacheKey(trimmed, lang);
  if (audioCacheMap.has(key)) return;

  const backendLang = mapToBackendLanguage(lang);

  const fetchPromise = synthesizeSpeech(trimmed, backendLang)
    .then((result) => {
      saveToDiskCache(key, result.uri);
      return result;
    })
    .catch((err) => {
      audioCacheMap.delete(key);
      throw err;
    });

  audioCacheMap.set(key, fetchPromise);
}

/**
 * Pre-fetches a batch of text items in the background.
 */
export function prefetchBatch(texts: string[], lang: string): void {
  for (const text of texts) {
    if (text) {
      prefetchSpeech(text, lang);
    }
  }
}

/**
 * Safely plays audio for speech therapy drills.
 * Persistent across app refreshes & restarts.
 */
export async function speakText(
  text: string,
  lang: string,
  options?: {
    isPhoneme?: boolean;
    onStart?: () => void;
    onDone?: () => void;
    onError?: (error: Error) => void;
  }
): Promise<void> {
  // Ensure disk cache hydration is complete
  await hydrateDiskCache();

  // Stop existing playback
  stopSpeech();

  const trimmed = text.trim();
  if (!trimmed) return;

  const backendLang = mapToBackendLanguage(lang);

  // 1. Isolated Phonemes & Single Letters: use precise phoneme synthesizer
  if (options?.isPhoneme || isSinglePhoneme(trimmed)) {
    try {
      options?.onStart?.();

      const deviceLang =
        backendLang === "sw" ? "sw-KE" : backendLang === "lug" ? "sw-KE" : "en-US";

      const cleanPhoneme = trimmed.replace(/[/]/g, "").trim();

      Speech.speak(cleanPhoneme, {
        language: deviceLang,
        pitch: 1.0,
        rate: 0.75, // Slower rate for isolated phoneme clarity
        onDone: options?.onDone,
        onStopped: options?.onDone,
        onError: (e) => options?.onError?.(e as Error),
      });
      return;
    } catch (e: any) {
      options?.onError?.(e as Error);
      return;
    }
  }

  // 2. Full Vocabulary Words & Sentences: use Modal SALT AI Voice Model
  const key = getCacheKey(trimmed, lang);

  try {
    options?.onStart?.();

    let audioPromise = audioCacheMap.get(key);
    if (!audioPromise) {
      audioPromise = synthesizeSpeech(trimmed, backendLang).then((res) => {
        saveToDiskCache(key, res.uri);
        return res;
      });
      audioCacheMap.set(key, audioPromise);
    }

    const { uri } = await audioPromise;

    await setAudioModeAsync({
      allowsRecording: false,
      playsInSilentMode: true,
    });

    const player = createAudioPlayer({ uri });
    activePlayer = player;

    player.addListener("playbackStatusUpdate", (status: any) => {
      if (status?.didJustFinish || status?.status === "idle") {
        options?.onDone?.();
        if (activePlayer === player) {
          activePlayer = null;
        }
      }
    });

    player.play();
  } catch (err: any) {
    console.warn("[TTS] AI Voice Model synthesis failed or offline. Using device fallback:", err?.message || err);
    audioCacheMap.delete(key);

    const deviceLang = backendLang === "sw" ? "sw-KE" : backendLang === "lug" ? "sw-KE" : "en-US";

    Speech.speak(trimmed, {
      language: deviceLang,
      pitch: 1.0,
      rate: 0.85,
      onDone: options?.onDone,
      onStopped: options?.onDone,
      onError: (e) => options?.onError?.(e as Error),
    });
  }
}

/**
 * Stop any active AI voice playback or device TTS.
 */
export function stopSpeech(): void {
  try {
    if (activePlayer) {
      activePlayer.pause();
      activePlayer.release();
      activePlayer = null;
    }
  } catch {
    // Ignore cleanup
  }
  try {
    Speech.stop();
  } catch {
    // Ignore cleanup
  }
}
