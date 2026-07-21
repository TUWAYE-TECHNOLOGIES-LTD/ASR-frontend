import * as FileSystem from "expo-file-system/legacy";
import { EncodingType } from "expo-file-system/legacy";
import { languageStore } from "../store/language.store";
import { TTS_BASE_URL } from "../constants/config";

const TIMEOUT_MS = 600_000; // 10 minutes — SALT cold start + first-time HF downloads

/**
 * Calls the Luganda TTS API and returns a local file URI for playback.
 * Writing to a temp file is required for Android — data URIs don't play reliably.
 */
export interface Viseme {
  start: number;
  end: number;
  value: string;
}

export interface TTSResult {
  uri: string;
  visemes: Viseme[];
}

export async function synthesizeSpeech(
  text: string,
  language?: "en" | "lug",
): Promise<TTSResult> {
  const trimmed = text.trim();
  if (!trimmed || trimmed === "." || trimmed.replace(/[^a-zA-Z]/g, "").length < 2) {
    throw new Error(
      "Nothing to speak. Add or record a message with at least a few letters first.",
    );
  }

  const rawLang = language ?? languageStore.getState().language;
  const lang = (rawLang.toLowerCase() === "lg" || rawLang.toLowerCase() === "lug") ? "lug" : "en";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const encodedText = encodeURIComponent(trimmed);
    const url = `${TTS_BASE_URL}?text=${encodedText}&language=${lang}`;
    console.log(`[TTS] language=${lang} text=${trimmed.slice(0, 80)}`);

    const response = await fetch(url, {
      method: "GET",
      signal: controller.signal,
    });

    if (!response.ok) {
      const body = await response.text().catch(() => "");
      throw new Error(`TTS failed (${response.status}): ${body}`);
    }

    const contentType = response.headers.get("content-type") ?? "";
    let base64: string;
    let visemes: Viseme[] = [];

    if (contentType.includes("audio/")) {
      // Raw audio bytes from GET endpoint
      const buffer = await response.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let binary = "";
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      base64 = btoa(binary);
    } else {
      const data = await response.json();
      if (data.visemes) {
        visemes = data.visemes;
      }
      if (data.audio_base64) {
        base64 = data.audio_base64;
      } else if (data.audio) {
        base64 = data.audio;
      } else if (data.audio_url || data.url) {
        // Already a URL — return directly
        return { uri: data.audio_url ?? data.url, visemes };
      } else {
        throw new Error("TTS response did not contain audio data");
      }
    }

    // Write to a temp WAV file — Android requires a real file URI for playback
    const fileUri = `${FileSystem.cacheDirectory}tts_${Date.now()}.wav`;
    await FileSystem.writeAsStringAsync(fileUri, base64, {
      encoding: EncodingType.Base64,
    });

    // Verify the file was written successfully
    const info = await FileSystem.getInfoAsync(fileUri);
    if (!info.exists || info.size === 0) {
      throw new Error("Audio file write failed or is empty.");
    }

    return { uri: fileUri, visemes };
  } catch (err: any) {
    if (err.name === "AbortError") {
      throw new Error("TTS timed out. Please try again.");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
// TTS service — calls Modal Spark-TTS-SALT (Sunbird SALT voices).
// Supports "en" (Ugandan English) and "lug" (Luganda).

export const ttsService = {
  /**
   * Returns a GET URL that streams WAV audio from the TTS endpoint.
   * expo-audio can play this URL directly without downloading to disk.
   */
  getAudioUrl(text: string, language: "en" | "lug" = "en"): string {
    // URLSearchParams doesn't work in React Native — manually build query string
    const encodedText = encodeURIComponent(text);
    return `${TTS_BASE_URL}?text=${encodedText}&language=${language}`;
  },
};
