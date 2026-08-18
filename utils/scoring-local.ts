/**
 * Client-side scoring fallback when Modal Scorer is unavailable.
 * Enhanced with language-aware normalization and phoneme alias matching
 * for Luganda, Swahili, and English.
 */

// Common phoneme transcription variations produced by ASR models (Whisper/Modal)
const PHONEME_ALIASES: Record<string, string[]> = {
  a: ["a", "ah", "uh", "aa", "ha"],
  e: ["e", "eh", "ay", "ee"],
  i: ["i", "ee", "ih", "ey"],
  o: ["o", "oh", "aw", "oo"],
  u: ["u", "oo", "uh", "wu"],
  s: ["s", "es", "sa", "su"],
  th: ["th", "the", "tha", "eth"],
  r: ["r", "ar", "er", "ra", "re"],
  "ng'": ["ng", "ng'", "nga", "ngi", "ngo", "ngu", "nng"],
  ng: ["ng", "ng'", "nga", "ngi", "ngo", "ngu"],
  ny: ["ny", "nyi", "nya", "nyo", "nyu", "nie"],
  dh: ["dh", "dha", "dhi", "da"],
  sh: ["sh", "sha", "shi", "sho", "ish"],
  ch: ["ch", "cha", "chi", "cho"],
};

export function levenshteinDistance(s1: string, s2: string): number {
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
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1,
        );
      }
    }
  }

  return matrix[len2][len1];
}

export function levenshteinRatio(s1: string, s2: string): number {
  const maxLen = Math.max(s1.length, s2.length);
  if (maxLen === 0) return 100;
  const distance = levenshteinDistance(s1, s2);
  return ((maxLen - distance) / maxLen) * 100;
}

/**
 * Clean text from punctuation and normalize for language rules.
 */
function normalizeText(text: string, language?: string): string {
  if (!text) return "";
  let clean = text
    .toLowerCase()
    .replace(/[.,/#!$%^&*;:{}=\-_`~()?"']/g, "")
    .replace(/\s+/g, " ")
    .trim();

  const code = (language || "").toUpperCase();

  // Luganda specific phonetic normalizations
  if (code === "LG" || code === "LUG") {
    // Normalize Luganda apostrophes in ng'
    clean = clean.replace(/ng'/g, "ng");
    // Normalize l/r allophones in Luganda
    clean = clean.replace(/r/g, "l");
    // Normalize long vowels to single for fuzzy distance calculations
    clean = clean
      .replace(/aa/g, "a")
      .replace(/ee/g, "e")
      .replace(/ii/g, "i")
      .replace(/oo/g, "o")
      .replace(/uu/g, "u");
  }

  return clean;
}

/**
 * Phoneme-aware matching for single sound drills
 */
function scorePhonemeMatch(transcribed: string, reference: string): number {
  const cleanRef = reference.toLowerCase().trim().replace(/[/]/g, "");
  const cleanTrans = transcribed.toLowerCase().trim().replace(/[^a-z']/g, "");

  if (!cleanTrans) return 0;
  if (cleanTrans === cleanRef) return 100;

  // Check alias list
  const aliases = PHONEME_ALIASES[cleanRef];
  if (aliases && aliases.includes(cleanTrans)) {
    return 95;
  }

  // Check if transcription starts with or contains target phoneme
  if (cleanTrans.startsWith(cleanRef) || cleanTrans.includes(cleanRef)) {
    return 85;
  }

  return levenshteinRatio(cleanTrans, cleanRef);
}

export function calculatePronunciationScore(
  transcribed: string,
  reference: string,
  language?: string,
): number {
  if (!transcribed || !reference) return 0;

  const refCleanRaw = reference.toLowerCase().trim();
  const transCleanRaw = transcribed.toLowerCase().trim();

  // Check if this is a single phoneme / sound drill
  if (!refCleanRaw.includes(" ") && refCleanRaw.length <= 4) {
    return Math.round(scorePhonemeMatch(transCleanRaw, refCleanRaw));
  }

  const normTrans = normalizeText(transcribed, language);
  const normRef = normalizeText(reference, language);

  if (normTrans === normRef) return 100;

  if (!normRef.includes(" ")) {
    const rawRatio = levenshteinRatio(transCleanRaw, refCleanRaw);
    const normRatio = levenshteinRatio(normTrans, normRef);
    return Math.round(Math.max(rawRatio, normRatio));
  }

  const transWords = normTrans.split(/\s+/).filter(Boolean);
  const refWords = normRef.split(/\s+/).filter(Boolean);

  const wordScores = refWords.map((refWord, i) =>
    levenshteinRatio(transWords[i] ?? "", refWord),
  );

  if (!wordScores.length) return 0;
  return Math.round(
    wordScores.reduce((sum, score) => sum + score, 0) / wordScores.length,
  );
}

export function calculateFluencyScore(
  transcribed: string,
  reference: string,
): number {
  if (!transcribed) return 0;
  if (!reference) return 50;

  const transWords = transcribed.split(/\s+/).filter(Boolean).length;
  const refWords = reference.split(/\s+/).filter(Boolean).length;
  const ratio = transWords / Math.max(refWords, 1);

  if (ratio === 0) return 0;
  if (ratio < 0.5) return 40;
  if (ratio < 0.8) return 60;
  if (ratio <= 1.2) return 80;
  if (ratio <= 1.5) return 70;
  return 50;
}

export function calculateWeakSounds(
  transcribed: string,
  reference: string,
  threshold = 70,
  language?: string,
): string[] {
  const normTrans = normalizeText(transcribed, language);
  const normRef = normalizeText(reference, language);
  const refWords = normRef.split(/\s+/).filter(Boolean);

  if (!refWords.length) return [];
  if (refWords.length === 1 && refWords[0].length <= 6) {
    const score = calculatePronunciationScore(transcribed, reference, language);
    return score < threshold ? [reference] : [];
  }

  const transWords = normTrans.split(/\s+/).filter(Boolean);
  return refWords.filter((refWord, i) => {
    const transWord = transWords[i] ?? "";
    return levenshteinRatio(transWord, refWord) < threshold;
  });
}

export function calculateOverallRating(score: number): string {
  if (score >= 80) return "Excellent!";
  if (score >= 70) return "Good";
  if (score >= 50) return "Keep practicing";
  return "Try again";
}

export function scoreLocally(
  transcription: string,
  referenceText: string,
  language?: string,
): {
  transcription: string;
  reference: string;
  pronunciation: number;
  fluency: number;
  overall: string;
  weak_sounds: string[];
} {
  const pronunciation = calculatePronunciationScore(
    transcription,
    referenceText,
    language,
  );
  const fluency = calculateFluencyScore(transcription, referenceText);
  
  const isSingleWordOrPhoneme = !referenceText.trim().includes(" ");
  // For single words or poor pronunciation (< 50%), pronunciation accuracy governs overall score
  const overallScore = (isSingleWordOrPhoneme || pronunciation < 50)
    ? pronunciation
    : Math.round((pronunciation * 0.7) + (fluency * 0.3));

  return {
    transcription,
    reference: referenceText,
    pronunciation,
    fluency,
    overall: calculateOverallRating(overallScore),
    weak_sounds: calculateWeakSounds(
      transcription,
      referenceText,
      70,
      language,
    ),
  };
}
