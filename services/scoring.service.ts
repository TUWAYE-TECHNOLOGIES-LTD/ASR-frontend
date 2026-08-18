import { ENDPOINTS } from "../constants/config";
import { readAudioAsBase64, getMimeType } from "../utils/audio-file";
import { scoreLocally } from "../utils/scoring-local";

const SCORE_URL = ENDPOINTS.score;
const TIMEOUT_MS = 120_000;

export type ScoreResult = {
  transcription: string;
  reference: string;
  pronunciation: number;
  fluency: number;
  overall: string;
  weak_sounds: string[];
  /** True when Modal Scorer was used; false when local fallback ran */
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
  };
}

async function scoreWithModal(
  audioUri: string,
  referenceText: string,
  backendLanguage: "en" | "lug" | "sw",
  signal: AbortSignal,
): Promise<ScoreResult> {
  const base64Audio = await readAudioAsBase64(audioUri);
  const mimeType = getMimeType(audioUri);

  const response = await fetch(SCORE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      audio_base64: base64Audio,
      reference_text: referenceText,
      language: backendLanguage,
      mime_type: mimeType,
    }),
    signal,
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(
      `Scoring failed (${response.status}): ${body || response.statusText}`,
    );
  }

  const data = (await response.json()) as ServerScoreResponse;
  return normalizeServerScore(data, referenceText);
}

/**
 * Score a practice attempt: Modal Scorer (transcribe + compare) with local fallback.
 */
export async function scoreAttempt(
  audioUri: string,
  referenceText: string,
  language: string = "EN",
): Promise<ScoreResult> {
  const backendLanguage = mapUiLanguageToBackend(language);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  console.log("=== scoreAttempt ===", {
    reference: referenceText,
    language: backendLanguage,
    scoreUrl: SCORE_URL,
  });

  try {
    return await scoreWithModal(
      audioUri,
      referenceText,
      backendLanguage,
      controller.signal,
    );
  } catch (serverErr: unknown) {
    const message =
      serverErr instanceof Error ? serverErr.message : String(serverErr);
    console.warn("Modal Scorer unavailable, using local fallback:", message);

    if (controller.signal.aborted) {
      throw new Error("Scoring timed out. Please try again.");
    }

    // Fallback: transcribe via same payload shape on transcribe endpoint, then score locally
    try {
      const base64Audio = await readAudioAsBase64(audioUri);
      const transcribeResponse = await fetch(ENDPOINTS.transcribe, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          audio_base64: base64Audio,
          language: backendLanguage,
          mime_type: getMimeType(audioUri),
        }),
        signal: controller.signal,
      });

      if (!transcribeResponse.ok) {
        throw serverErr;
      }

      const transcribeData = await transcribeResponse.json();
      const transcription =
        transcribeData.transcription ?? transcribeData.text ?? "";

      return {
        ...scoreLocally(transcription, referenceText, language),
        usedServerScorer: false,
      };
    } catch {
      throw serverErr instanceof Error
        ? serverErr
        : new Error("Scoring failed. Please try again.");
    }
  } finally {
    clearTimeout(timer);
  }
}
