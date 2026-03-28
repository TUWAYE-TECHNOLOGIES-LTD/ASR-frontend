import * as FileSystem from "expo-file-system/legacy";
import { EncodingType } from "expo-file-system/legacy";
import { languageStore } from "../store/language.store";

const TTS_URL =
  "https://ack-7--acam-kagimu-whisper-endpoint-tts-synthesize.modal.run";
const TIMEOUT_MS = 300_000; // 5 minutes — covers cold start + model download

/**
 * Calls the Luganda TTS API and returns a local file URI for playback.
 * Writing to a temp file is required for Android — data URIs don't play reliably.
 */
export async function synthesizeSpeech(text: string): Promise<string> {
  const language = languageStore.getState().language;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    // Construct GET URL with query parameters
    const encodedText = encodeURIComponent(text);
    const url = `${TTS_URL}?text=${encodedText}&language=${language}`;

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
      if (data.audio_base64) {
        base64 = data.audio_base64;
      } else if (data.audio) {
        base64 = data.audio;
      } else if (data.audio_url || data.url) {
        // Already a URL — return directly
        return data.audio_url ?? data.url;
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

    return fileUri;
  } catch (err: any) {
    if (err.name === "AbortError") {
      throw new Error("TTS timed out. Please try again.");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
// TTS service — calls the Modal MMS-TTS endpoint (bundled in whisper_endpoint.py).
// Supports "en" (Ugandan English, facebook/mms-tts-eng)
//         "lug" (Luganda, facebook/mms-tts-lug)

export const ttsService = {
  /**
   * Returns a GET URL that streams WAV audio from the TTS endpoint.
   * expo-audio can play this URL directly without downloading to disk.
   */
  getAudioUrl(text: string, language: "en" | "lug" = "en"): string {
    // URLSearchParams doesn't work in React Native — manually build query string
    const encodedText = encodeURIComponent(text);
    return `${TTS_URL}?text=${encodedText}&language=${language}`;
  },
};
