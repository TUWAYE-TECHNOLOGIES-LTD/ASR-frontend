import { backendAuthHeaders } from "./backend-auth";
import { ENDPOINTS } from "../constants/config";
import { TranscriptionResult } from "../types/asr.types";
import { languageStore } from "../store/language.store";
import { captureAccount } from './account-storage';
import { measureSpeech } from './speech-diagnostics';
import { speechFailureMessage } from './speech-policy';
// FIX: expo-file-system v54 deprecated the old API — use legacy import
import * as FileSystem from "expo-file-system/legacy";

const MODAL_ASR_URL = ENDPOINTS.transcribe;

const TIMEOUT_MS = 300_000;

export async function testASRConnectivity(): Promise<{
  available: boolean;
  status?: number;
  responseTime?: number;
  error?: string;
}> {
  const startTime = Date.now();
  try {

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

    // A reachable URL (for example HTTP 405) is not a successful health check.
    return { available: response.ok, status: response.status, responseTime };
  } catch (err: any) {
    const responseTime = Date.now() - startTime;
    return {
      available: false,
      error: err?.message || "Unknown error",
      responseTime,
    };
  }
}

export async function logEndpointStatus(): Promise<void> {
  const status = await testASRConnectivity();
  console.info('[Speech connectivity]', { available: status.available, status: status.status });
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  options.signal?.addEventListener('abort',cancel,{ once:true });
  if (options.signal?.aborted) controller.abort();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    return response;
  } catch (err: any) {

    if (err.name === "AbortError") {
      throw new Error(
        "Transcription timed out. The server may be cold starting — please try again.",
      );
    }
    throw err;
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort',cancel);
  }
}

function isMeaningfulTranscription(text: string): boolean {
  return /[\p{L}\p{N}]/u.test(text.trim());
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
  maxRetries: number = 0,
  options?: { signal?: AbortSignal; language?: string },
): Promise<TranscriptionResult> {
  const account = captureAccount();
  const finish = measureSpeech('asr');
  const language = options?.language ?? languageStore.getState().language;
  const mimeType = getMimeType(audioUri);

  if (!audioUri || typeof audioUri !== "string") {
    throw new Error(`Invalid audio URI: ${audioUri}`);
  }

  try {
    // --- Step 1: Read audio file ---
    let base64Audio: string;
    try {
      base64Audio = await readAudioAsBase64(audioUri);
    } catch {
      // Local file errors are never retryable — throw immediately
      throw new Error('The recording could not be read. Please record again.');
    }

    // --- Step 2: Send to ASR server ---

    const payload = {
      audio_base64: base64Audio,
      language,
      mime_type: mimeType,
    };

    const auth = await backendAuthHeaders();
    account.assertCurrent();
    const response = await fetchWithTimeout(
      MODAL_ASR_URL,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          ...auth,
        },
        body: JSON.stringify(payload),
        signal:options?.signal,
      },
      TIMEOUT_MS,
    );
    account.assertCurrent();

    // --- Step 3: Handle server errors ---
    if (!response.ok) {

      if (response.status >= 500 && retryCount < maxRetries) {
        const backoffMs = 2000 + retryCount * 1000;
        await new Promise((resolve) => setTimeout(resolve, backoffMs));
        account.assertCurrent();
        return transcribeAudio(audioUri, retryCount + 1, maxRetries,options);
      }

      throw new Error(speechFailureMessage(response.status));
    }

    // --- Step 4: Parse response ---
    const data = await response.json();
    const transcription = String(
      data.transcription ?? data.text ?? data.result ?? "",
    ).trim();

    if (!isMeaningfulTranscription(transcription)) {
      throw new Error('No clear speech was detected. Record clearly, closer to the microphone, and try again.');
    }

    account.assertCurrent();
    if (options?.signal?.aborted) throw new Error('Transcription request cancelled');
    finish('ok'); return { transcription };
  } catch (err: any) {
    finish(options?.signal?.aborted ? 'cancelled' : 'failed');

    if (isRetryableNetworkError(err) && retryCount < maxRetries) {
      const backoffMs = 2000 + retryCount * 1000;
      await new Promise((resolve) => setTimeout(resolve, backoffMs));
      account.assertCurrent();
      return transcribeAudio(audioUri, retryCount + 1, maxRetries,options);
    }

    if (isRetryableNetworkError(err)) {
      throw new Error(
        'Speech processing is unavailable. Check your connection and retry.',
      );
    }

    throw err;
  }
}

export const asrService = {
  async uploadAudio(audioUri: string): Promise<{ transcription: string }> {
    return transcribeAudio(audioUri);
  },

  async testConnectivity(): Promise<boolean> {
    const result = await testASRConnectivity();
    return result.available;
  },
};
