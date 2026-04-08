const SCORING_URL = "https://chirumatic--tuwaye-speech-scoring-speechscorer-score.modal.run";
const CONTENT_URL = "https://chirumatic--tuwaye-speech-scoring-speechscorer-content.modal.run";
const TIMEOUT_MS = 60_000; // 60s — covers cold start + model inference

export type ScoreResult = {
  transcription: string;
  reference: string;
  pronunciation: number;
  fluency: number;
  overall: string;
  weak_sounds: string[];
};

export type PracticeItem = {
  id: string;
  text: string;
  display?: string;   // for sounds e.g. "/a/"
  hint?: string;
  translation?: string;
};

export async function scoreAttempt(audioUri: string, referenceText: string): Promise<ScoreResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  console.log("Scoring URI:", audioUri, "Reference:", referenceText);

  try {
    const formData = new FormData();
    // Ensure URI has file:// prefix for Android
    const uri = audioUri.startsWith("file://") ? audioUri : `file://${audioUri}`;
    formData.append("audio", {
      uri,
      name: "attempt.m4a",
      type: "audio/m4a",
    } as any);
    formData.append("reference_text", referenceText);

    const response = await fetch(SCORING_URL, {
      method: "POST",
      body: formData,
      signal: controller.signal,
    });

    if (!response.ok) {
      const body = await response.text().catch(() => "");
      throw new Error(`Scoring failed (${response.status}): ${body}`);
    }

    return await response.json();
  } catch (err: any) {
    if (err.name === "AbortError") throw new Error("Scoring timed out. Please try again.");
    console.error("Score fetch error:", err);
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchPracticeContent(type: "sounds" | "words" | "sentences"): Promise<PracticeItem[]> {
  const response = await fetch(`${CONTENT_URL}?type=${type}`, { method: "GET" });
  if (!response.ok) throw new Error("Failed to load practice content");
  return await response.json();
}
