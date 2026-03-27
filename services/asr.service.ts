import { ENDPOINTS } from "@/constants/config";
import { TranscriptionResult } from "@/types/asr.types";
import { api } from "./api";
import { languageStore } from "../store/language.store";

const MODAL_ASR_URL =
  "https://ack-7--acam-kagimu-whisper-endpoint-transcriber-transcribe.modal.run";

export const asrService = {
  async uploadAudio(audioUri: string): Promise<{ transcription: string }> {
    const language = languageStore.getState().language;

    const formData = new FormData();
    formData.append("wav", {
      uri: audioUri,
      type: "audio/wav",
      name: "recording.wav",
    } as any);
    formData.append("language", language);

    const response = await fetch(MODAL_ASR_URL, {
      method: "POST",
      body: formData,
    });

const TIMEOUT_MS = 300_000; // 5 minutes — covers cold start + model download on first run

async function fetchWithTimeout(url: string, options: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err: any) {
    if (err.name === "AbortError") {
      throw new Error("Transcription timed out. The server may be cold starting — please try again.");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/** Detect MIME type from URI extension so Android m4a/aac files are sent correctly. */
function getMimeType(uri: string): string {
  const ext = uri.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "m4a": return "audio/m4a";
    case "aac": return "audio/aac";
    case "mp4": return "audio/mp4";
    case "wav": return "audio/wav";
    case "webm": return "audio/webm";
    case "ogg": return "audio/ogg";
    default: return "audio/m4a"; // Android default
  }
}

export async function transcribeAudio(audioUri: string): Promise<TranscriptionResult> {
  const formData = new FormData();
  const mimeType = getMimeType(audioUri);

  formData.append("wav", {
    uri: audioUri,
    name: `recording.${audioUri.split(".").pop() ?? "m4a"}`,
    type: mimeType,
  } as any);
  // Model was fine-tuned with forced_decoder_ids using token 50259 (English marker)
  // Luganda isn't in Whisper's vocab so the model uses 'en' as its language token
  formData.append("language", "en");

  const response = await fetchWithTimeout(
    ENDPOINTS.transcribe,
    {
      method: "POST",
      body: formData,
      // Do NOT set Content-Type manually — fetch must auto-set it with the multipart boundary
    },
    TIMEOUT_MS,
  );

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    console.error("ASR error body:", body);
    throw new Error(`Transcription failed (${response.status})`);
  }

  const data = await response.json();
  // Modal endpoint returns { transcription, result, segments, ... }
  return { transcription: data.transcription ?? data.result ?? "" };
}
