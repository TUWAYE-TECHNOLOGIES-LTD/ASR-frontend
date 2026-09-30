import { ENDPOINTS } from "../constants/config";
import { TranscriptionResult } from "../types/asr.types";
import { languageStore } from "../store/language.store";
// FIX: expo-file-system v54 deprecated the old API — use legacy import
import * as FileSystem from "expo-file-system/legacy";

const MODAL_ASR_URL = ENDPOINTS.transcribe;

const TIMEOUT_MS = 300_000;

let lastWarmupTime = 0;
const WARMUP_THROTTLE_MS = 60_000; // Throttle to avoid duplicate pings within 60s

/**
 * Pre-warms all Modal serverless containers in the background (ASR, TTS, Scoring, Translation).
 * Fires non-blockingly so screen transitions and app launch are never delayed.
 */
export function warmupASR(): void {
  const now = Date.now();
  if (now - lastWarmupTime < WARMUP_THROTTLE_MS) {
    return;
  }
  lastWarmupTime = now;

  (async () => {
    try {
      console.log("🔥 [Pre-warm] Waking up all Modal backend containers (ASR, TTS, Score, Translate)...");
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);

      const urls = [
        ENDPOINTS.transcribe,
        ENDPOINTS.tts,
        ENDPOINTS.score,
        ENDPOINTS.translate,
      ];

      await Promise.allSettled(
        urls.map((url) =>
          fetch(url, {
            method: "OPTIONS",
            signal: controller.signal,
          }).catch(() => {})
        )
      );

      clearTimeout(timer);
      console.log("⚡ [Pre-warm] All Modal containers pinged");
    } catch {
      // Background pre-warm errors are safely ignored
    }
  })();
}

export async function testASRConnectivity(): Promise<{
  available: boolean;
  status?: number;
  responseTime?: number;
  error?: string;
}> {
  const startTime = Date.now();
  try {
    console.log("🏥 Testing ASR endpoint availability...");
    console.log("   URL:", MODAL_ASR_URL);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);

    const response = await fetch(MODAL_ASR_URL, {
      method: "HEAD",
      signal: controller.signal,
    }).catch(async () => {
      return fetch(MODAL_ASR_URL, {
        method: "OPTIONS",
        signal: controller.signal,
      });
    });

    clearTimeout(timer);
    const responseTime = Date.now() - startTime;

    console.log("✅ ASR endpoint is AVAILABLE", {
      status: response.status,
      responseTime: `${responseTime}ms`,
    });

    return { available: true, status: response.status, responseTime };
  } catch (err: any) {
    const responseTime = Date.now() - startTime;
    console.error("❌ ASR endpoint is NOT AVAILABLE:", {
      error: err?.message,
      responseTime: `${responseTime}ms`,
    });
    return {
      available: false,
      error: err?.message || "Unknown error",
      responseTime,
    };
  }
}

export async function logEndpointStatus(): Promise<void> {
  console.log("\n=== 📊 MODAL ENDPOINT STATUS CHECK ===");
  const asrStatus = await testASRConnectivity();

  console.log("ASR Endpoint Status:");
  console.log("  Available:", asrStatus.available ? "✅ YES" : "❌ NO");
  console.log("  URL:", MODAL_ASR_URL);
  if (asrStatus.available) {
    console.log("  HTTP Status:", asrStatus.status);
    console.log("  Response Time:", asrStatus.responseTime, "ms");
  } else {
    console.log("  Error:", asrStatus.error);
  }
  console.log("===================================\n");
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    console.log("🔄 Fetch attempt:", { url, method: options.method });
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    console.log("✅ Fetch succeeded with status:", response.status);
    return response;
  } catch (err: any) {
    console.error("❌ Fetch failed:");
    console.error("  Error name:", err?.name);
    console.error("  Error message:", err?.message);
    console.error("  Error code:", err?.code);

    if (err.name === "AbortError") {
      throw new Error(
        "Transcription timed out. The server may be cold starting — please try again.",
      );
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

const SILENCE_HALLUCINATIONS = new Set([
  ".",
  "..",
  "...",
  ",",
  "-",
  "you",
  "thank you",
  "thanks",
  "thanks for watching",
]);

function isMeaningfulTranscription(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (SILENCE_HALLUCINATIONS.has(trimmed.toLowerCase())) return false;
  const letters = trimmed.replace(/[^a-zA-Z]/g, "");
  return letters.length >= 2;
}

function getMimeType(uri: string): string {
  const ext = uri.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "m4a":
      return "audio/m4a";
    case "aac":
      return "audio/aac";
    case "mp4":
      return "audio/mp4";
    case "wav":
      return "audio/wav";
    case "webm":
      return "audio/webm";
    case "ogg":
      return "audio/ogg";
    default:
      return "audio/m4a";
  }
}

function isRetryableNetworkError(err: any): boolean {
  // Explicitly exclude local errors — no point retrying these
  if (err?.message?.includes("Failed to read audio file")) return false;
  if (err?.message?.includes("Audio file is empty")) return false;
  if (err?.message?.includes("Invalid audio URI")) return false;
  if (err?.message?.includes("does not exist")) return false;

  return (
    err?.message?.includes("Network request failed") ||
    err?.message?.includes("Failed to fetch") ||
    err?.message?.includes("ECONNREFUSED") ||
    err?.message?.includes("ETIMEDOUT") ||
    err?.message?.includes("network error") ||
    err?.code === "NETWORK_ERROR" ||
    err?.code === "ECONNREFUSED" ||
    err?.code === "ETIMEDOUT"
  );
}

async function readAudioAsBase64(audioUri: string): Promise<string> {
  // Check file exists first
  const fileInfo = await FileSystem.getInfoAsync(audioUri);
  if (!fileInfo.exists) {
    throw new Error(`Audio file does not exist at path: ${audioUri}`);
  }

  console.log("📁 File info:", {
    exists: fileInfo.exists,
    size: (fileInfo as any).size ?? "unknown",
    uri: fileInfo.uri,
  });

  const base64 = await FileSystem.readAsStringAsync(audioUri, {
    encoding: FileSystem.EncodingType.Base64,
  });

  if (!base64 || base64.length === 0) {
    throw new Error(
      "Audio file is empty (0 bytes). Recording may have failed.",
    );
  }

  return base64;
}

export async function transcribeAudio(
  audioUri: string,
  retryCount: number = 0,
  maxRetries: number = 3,
): Promise<TranscriptionResult> {
  const language = languageStore.getState().language;
  const mimeType = getMimeType(audioUri);

  console.log("=== transcribeAudio START (Base64 Method) ===");
  console.log("Audio URI:", audioUri);
  console.log("Language:", language);
  console.log("MIME Type:", mimeType);
  console.log("Attempt:", retryCount + 1, "of", maxRetries + 1);

  if (!audioUri || typeof audioUri !== "string") {
    throw new Error(`Invalid audio URI: ${audioUri}`);
  }

  try {
    // --- Step 1: Read audio file ---
    console.log("📖 Reading audio file as base64...");
    let base64Audio: string;
    try {
      base64Audio = await readAudioAsBase64(audioUri);
      console.log(
        "✅ File read successfully. Size:",
        base64Audio.length,
        "chars",
      );
    } catch (readErr: any) {
      // Local file errors are never retryable — throw immediately
      throw new Error(`Failed to read audio file: ${readErr?.message}`);
    }

    // --- Step 2: Send to ASR server ---
    console.log("📤 Sending base64 audio via JSON POST...");

    const payload = {
      audio_base64: base64Audio,
      language,
      mime_type: mimeType,
    };
    console.log("  Payload size:", JSON.stringify(payload).length, "bytes");

    const response = await fetchWithTimeout(
      MODAL_ASR_URL,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      },
      TIMEOUT_MS,
    );

    console.log("✅ Response received with status:", response.status);

    // --- Step 3: Handle server errors ---
    if (!response.ok) {
      const body = await response.text().catch(() => "");
      console.error("❌ ASR error response:", {
        status: response.status,
        statusText: response.statusText,
        body: body.substring(0, 500),
      });

      if (response.status >= 500 && retryCount < maxRetries) {
        const backoffMs = 2000 + retryCount * 1000;
        console.log(`🔄 Server error (5xx), retrying in ${backoffMs}ms...`);
        await new Promise((resolve) => setTimeout(resolve, backoffMs));
        return transcribeAudio(audioUri, retryCount + 1, maxRetries);
      }

      throw new Error(
        `Transcription failed (${response.status}): ${body || response.statusText}`,
      );
    }

    // --- Step 4: Parse response ---
    const data = await response.json();
    const transcription = String(
      data.transcription ?? data.text ?? data.result ?? "",
    ).trim();

    console.log("✅ Transcription response:", JSON.stringify(data));

    if (!isMeaningfulTranscription(transcription)) {
      const detail =
        data.detail ??
        data.message ??
        `No clear speech detected (model returned "${transcription || "(empty)"}"). ` +
          "Speak for at least 2 seconds, closer to the microphone, then try again.";
      throw new Error(
        typeof detail === "string" ? detail : JSON.stringify(detail),
      );
    }

    console.log("   Result:", transcription.substring(0, 100));
    console.log("=== transcribeAudio SUCCESS ===\n");

    return { transcription };
  } catch (err: any) {
    console.error("❌ transcribeAudio error on attempt", retryCount + 1);
    console.error("  Error name:", err?.name);
    console.error("  Error message:", err?.message);
    console.error("  Error code:", err?.code);

    if (isRetryableNetworkError(err) && retryCount < maxRetries) {
      const backoffMs = 2000 + retryCount * 1000;
      console.log(
        `🔄 Network error detected. Retrying in ${backoffMs}ms... (attempt ${retryCount + 2}/${maxRetries + 1})`,
      );
      await new Promise((resolve) => setTimeout(resolve, backoffMs));
      return transcribeAudio(audioUri, retryCount + 1, maxRetries);
    }

    if (isRetryableNetworkError(err)) {
      console.error(
        "❌ FINAL ERROR: Network failure after",
        maxRetries + 1,
        "attempts",
      );
      throw new Error(
        `Cannot reach ASR server after ${maxRetries + 1} attempts.\n\nPlease check:\n1. Device has internet connection\n2. Modal endpoint is deployed and running\n3. No firewall or VPN is blocking modal.run`,
      );
    }

    console.error("=== transcribeAudio FAILED ===\n");
    throw err;
  }
}

import { scoreLocally } from "../utils/scoring-local";

export const asrService = {
  async uploadAudio(audioUri: string): Promise<{ transcription: string }> {
    return transcribeAudio(audioUri);
  },

  async getScore(transcription: string, expected: string) {
    const result = scoreLocally(transcription, expected);
    return {
      score: result.pronunciation,
      pronunciation: result.pronunciation,
      fluency: result.fluency,
      overall: result.overall,
      weak_sounds: result.weak_sounds,
    };
  },

  async testConnectivity(): Promise<boolean> {
    const result = await testASRConnectivity();
    return result.available;
  },
};
