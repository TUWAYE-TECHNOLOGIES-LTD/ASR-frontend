import * as FileSystem from "expo-file-system/legacy";
import { EncodingType } from "expo-file-system/legacy";

const TTS_URL = "https://chirumatic--luganda-tts-api-ttsmodel-speak.modal.run";
const TIMEOUT_MS = 300_000; // 5 minutes — covers cold start + model download

/**
 * Calls the Luganda TTS API and returns a local file URI for playback.
 * Writing to a temp file is required for Android — data URIs don't play reliably.
 */
export async function synthesizeSpeech(text: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(TTS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const body = await response.text().catch(() => "");
      throw new Error(`TTS failed (${response.status}): ${body}`);
    }

    const contentType = response.headers.get("content-type") ?? "";
    let base64: string;

    if (contentType.includes("audio/")) {
      // Raw audio bytes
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
