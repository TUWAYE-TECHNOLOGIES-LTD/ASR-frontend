import { ENDPOINTS } from "../constants/config";
import { readAudioAsBase64, getMimeType } from "../utils/audio-file";
import { backendAuthHeaders } from "./backend-auth";
import { captureAccount } from './account-storage';
import { measureSpeech } from './speech-diagnostics';
import { speechFailureMessage } from './speech-policy';

const SCORE_URL = ENDPOINTS.score;
const TIMEOUT_MS = 240_000; // Bounded allowance for admission, queueing and cold inference.

export type ScoreResult = {
  transcription: string;
  reference: string;
  pronunciation: number;
  fluency: number;
  overall: string;
  weak_sounds: string[];
  transcript_accuracy?: number;
  score_version?: string;
  measurement?: string;
  fluency_measured?: boolean;
  /** True when the authenticated server scorer completed successfully. */
  usedServerScorer?: boolean;
};

export type PracticeItem = {
  id: string;
  text: string;
  display?: string;
  hint?: string;
  translation?: string;
  image_url?: string;
  illustration_url?: string;
  speech_text?: string;
};

export function getAccuracyScore(score: ScoreResult | null | undefined): number {
  if (!score) return 0;
  if (Number.isFinite(score.transcript_accuracy)) return Math.round(score.transcript_accuracy!);

  if (typeof score.overall === "number" && !isNaN(score.overall)) {
    return Math.round(score.overall);
  }

  if (typeof score.overall === "string") {
    const parsed = parseFloat(score.overall);
    if (!isNaN(parsed) && Number.isFinite(parsed)) {
      return Math.round(parsed);
    }
  }

  const pron = Number(score.pronunciation ?? 0);
  const flue = Number(score.fluency ?? 0);
  const ref = (score.reference || "").trim();

  // For single words or poor pronunciation (< 50%), pronunciation accuracy governs overall score
  if (!ref.includes(" ") || pron < 50) {
    return Math.round(pron);
  }

  return Math.round((pron * 0.7) + (flue * 0.3));
}

function mapUiLanguageToBackend(language: string): "en" | "lug" | "sw" {
  if (language === "LG" || language === "lug") return "lug";
  if (language === "SW" || language === "sw") return "sw";
  return "en";
}

type ServerScoreResponse = {
  transcription?: string;
  reference?: string;
  pronunciation?: number;
  fluency?: number;
  overall?: string;
  weak_sounds?: string[];
  transcript_accuracy?: number;
  score_version?: string;
  measurement?: string;
  fluency_measured?: boolean;
};

function normalizeServerScore(
  data: ServerScoreResponse,
  referenceText: string,
): ScoreResult {
  const pronunciation = Number(data.pronunciation ?? 0);
  const fluency = Number(data.fluency ?? 0);

  return {
    transcription: (data.transcription ?? "").trim(),
    reference: data.reference ?? referenceText,
    pronunciation: Number.isFinite(pronunciation) ? pronunciation : 0,
    fluency: Number.isFinite(fluency) ? fluency : 0,
    overall: data.overall ?? "Try again",
    weak_sounds: Array.isArray(data.weak_sounds) ? data.weak_sounds : [],
    usedServerScorer: true,
    transcript_accuracy: data.transcript_accuracy,
    score_version: data.score_version,
    measurement: data.measurement,
    fluency_measured: data.fluency_measured,
  };
}

async function scoreWithModal(
  audioUri: string,
  referenceText: string,
  backendLanguage: "en" | "lug" | "sw",
  signal: AbortSignal,
): Promise<ScoreResult> {
  const account = captureAccount();
  const base64Audio = await readAudioAsBase64(audioUri);
  const mimeType = getMimeType(audioUri);

  const auth = await backendAuthHeaders();
  account.assertCurrent();
  const response = await fetch(SCORE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...auth,
    },
    body: JSON.stringify({
      audio_base64: base64Audio,
      reference_text: referenceText,
      language: backendLanguage,
      mime_type: mimeType,
    }),
    signal,
  });
  account.assertCurrent();

  if (!response.ok) {
    throw new Error(speechFailureMessage(response.status));
  }

  const data = (await response.json()) as ServerScoreResponse;
  account.assertCurrent();
  if (signal.aborted) throw new Error('Scoring cancelled');
  return normalizeServerScore(data, referenceText);
}

/**
 * Score a practice attempt: Authenticated Modal Scorer; failures remain unscored.
 */
export async function scoreAttempt(
  audioUri: string,
  referenceText: string,
  language: string = "EN",
  signal?: AbortSignal,
): Promise<ScoreResult> {
  const finish = measureSpeech('scoring');
  const backendLanguage = mapUiLanguageToBackend(language);
  const controller = new AbortController();
  const cancel = () => controller.abort();
  signal?.addEventListener('abort', cancel, { once: true });
  if (signal?.aborted) controller.abort();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const result = await scoreWithModal(
      audioUri,
      referenceText,
      backendLanguage,
      controller.signal,
    );
    finish('ok'); return result;
  } catch (error: unknown) {
    finish(signal?.aborted ? 'cancelled' : 'failed');
    // Authorization, usage and no-speech failures must remain unscored.
    if (signal?.aborted) throw new Error("Scoring cancelled.");
    if (controller.signal.aborted) throw new Error("Scoring timed out. Please try again.");
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}
