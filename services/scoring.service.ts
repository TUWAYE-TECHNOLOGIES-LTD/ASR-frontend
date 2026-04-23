const TRANSCRIBE_URL =
  "https://ack-7--acam-kagimu-whisper-endpoint-transcriber-transcri-1ca5af.modal.run";
const CONTENT_URL =
  "https://chirumatic--tuwaye-speech-scoring-speechscorer-content.modal.run";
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
  display?: string; // for sounds e.g. "/a/"
  hint?: string;
  translation?: string;
};

export async function scoreAttempt(
  audioUri: string,
  referenceText: string,
  language: string = "EN",
): Promise<ScoreResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  // Map frontend language codes (EN, LG) to backend codes (en, lug)
  const backendLanguage =
    language === "EN" ? "en" : language === "LG" ? "lug" : "en";

  console.log(
    "Scoring attempt:",
    "audioUri=",
    audioUri,
    "reference=",
    referenceText,
    "language=",
    backendLanguage,
  );

  try {
    // Step 1: Get transcription from proven Transcriber endpoint
    const uri = audioUri.startsWith("file://")
      ? audioUri
      : `file://${audioUri}`;

    // Read file as base64
    const FileSystem = await import("expo-file-system/legacy");
    const base64Audio = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    console.log("Audio loaded as base64:", base64Audio.length, "chars");

    const transcribePayload = {
      audio_base64: base64Audio,
      language: backendLanguage,
      mime_type: "audio/m4a",
    };

    console.log("Calling transcriber endpoint...");
    const transcribeResponse = await fetch(TRANSCRIBE_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(transcribePayload),
      signal: controller.signal,
    });

    if (!transcribeResponse.ok) {
      const body = await transcribeResponse.text().catch(() => "");
      throw new Error(
        `Transcription failed (${transcribeResponse.status}): ${body}`,
      );
    }

    const transcribeData = await transcribeResponse.json();
    const transcription = transcribeData.transcription ?? "";

    console.log("✓ Transcription successful:", transcription);

    // Step 2: Calculate scores locally
    console.log("Calculating scores locally...");
    const pronunciation = calculatePronunciationScore(
      transcription,
      referenceText,
    );
    const fluency = calculateFluencyScore(transcription, referenceText);
    const overallScore = (pronunciation + fluency) / 2;
    const overall = calculateOverallRating(overallScore);

    console.log(
      `✓ Scores calculated: pronunciation=${pronunciation}, fluency=${fluency}`,
    );

    return {
      transcription,
      reference: referenceText,
      pronunciation,
      fluency,
      overall,
      weak_sounds: [],
    };
  } catch (err: any) {
    if (err.name === "AbortError")
      throw new Error("Scoring timed out. Please try again.");
    console.error("Score attempt error:", err);
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

// Levenshtein distance algorithm for fuzzy string matching
function levenshteinDistance(s1: string, s2: string): number {
  const len1 = s1.length;
  const len2 = s2.length;
  const matrix: number[][] = [];

  for (let i = 0; i <= len2; i++) {
    matrix[i] = [i];
  }

  for (let j = 0; j <= len1; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= len2; i++) {
    for (let j = 1; j <= len1; j++) {
      if (s2.charAt(i - 1) === s1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1, // insertion
          matrix[i - 1][j] + 1, // deletion
        );
      }
    }
  }

  return matrix[len2][len1];
}

// Convert Levenshtein distance to similarity ratio (0-100%)
function levenshteinRatio(s1: string, s2: string): number {
  const maxLen = Math.max(s1.length, s2.length);
  if (maxLen === 0) return 100;

  const distance = levenshteinDistance(s1, s2);
  return ((maxLen - distance) / maxLen) * 100;
}

// Local scoring functions
function calculatePronunciationScore(
  transcribed: string,
  reference: string,
): number {
  if (!transcribed || !reference) return 0;

  const trans_clean = transcribed.toLowerCase().trim();
  const ref_clean = reference.toLowerCase().trim();

  console.log(`  Pronunciation: comparing "${trans_clean}" vs "${ref_clean}"`);

  // Multiple words (sentence): word-by-word fuzzy matching
  if (ref_clean.includes(" ")) {
    const trans_words = trans_clean.split(/\s+/).filter((w) => w);
    const ref_words = ref_clean.split(/\s+/).filter((w) => w);

    const wordScores = ref_words.map((ref_word, i) => {
      const trans_word = trans_words[i] || "";
      return levenshteinRatio(trans_word, ref_word);
    });

    const avgScore =
      wordScores.length > 0
        ? wordScores.reduce((a, b) => a + b, 0) / wordScores.length
        : 0;

    console.log(
      `    Sentence mode: word scores=[${wordScores.map((s) => s.toFixed(1)).join(", ")}] → avg ${avgScore.toFixed(1)}%`,
    );
    return Math.round(avgScore);
  }

  // Single word or sound: fuzzy matching
  const score = levenshteinRatio(trans_clean, ref_clean);
  console.log(
    `    Single word/sound mode: Levenshtein ratio = ${score.toFixed(1)}%`,
  );
  return Math.round(score);
}

function calculateFluencyScore(transcribed: string, reference: string): number {
  if (!transcribed) {
    console.log(`  Fluency: no transcription = 0%`);
    return 0;
  }
  if (!reference) {
    console.log(`  Fluency: no reference = 50%`);
    return 50;
  }

  const trans_words = transcribed.split(/\s+/).filter((w) => w).length;
  const ref_words = reference.split(/\s+/).filter((w) => w).length;
  const ratio = trans_words / Math.max(ref_words, 1);

  console.log(
    `  Fluency: ${trans_words} words vs ${ref_words} reference = ratio ${ratio.toFixed(2)}`,
  );

  let score = 50;
  if (ratio === 0) score = 0;
  else if (ratio < 0.5)
    score = 40; // Too quiet
  else if (ratio < 0.8)
    score = 60; // Under-spoken
  else if (ratio <= 1.2)
    score = 80; // Good
  else if (ratio <= 1.5)
    score = 70; // Over-spoken
  else score = 50; // Way off

  console.log(`    Score: ${score}%`);
  return score;
}

function calculateOverallRating(score: number): string {
  if (score >= 80) return "Excellent!";
  if (score >= 70) return "Good";
  if (score >= 50) return "Keep practicing";
  return "Try again";
}

export async function fetchPracticeContent(
  type: "sounds" | "words" | "sentences",
): Promise<PracticeItem[]> {
  const response = await fetch(`${CONTENT_URL}?type=${type}`, {
    method: "GET",
  });
  if (!response.ok) throw new Error("Failed to load practice content");
  return await response.json();
}
