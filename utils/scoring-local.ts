/** Client-side scoring fallback when Modal Scorer is unavailable. */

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

export function calculatePronunciationScore(
  transcribed: string,
  reference: string,
): number {
  if (!transcribed || !reference) return 0;

  const transClean = transcribed.toLowerCase().trim();
  const refClean = reference.toLowerCase().trim();

  if (!refClean.includes(" ")) {
    return Math.round(levenshteinRatio(transClean, refClean));
  }

  const transWords = transClean.split(/\s+/).filter(Boolean);
  const refWords = refClean.split(/\s+/).filter(Boolean);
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
): string[] {
  const transClean = transcribed.toLowerCase().trim();
  const refClean = reference.toLowerCase().trim();
  const refWords = refClean.split(/\s+/).filter(Boolean);

  if (!refWords.length) return [];
  if (refWords.length === 1 && refWords[0].length <= 6) {
    const score = levenshteinRatio(transClean, refClean);
    return score < threshold ? [reference] : [];
  }

  const transWords = transClean.split(/\s+/).filter(Boolean);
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
): {
  transcription: string;
  reference: string;
  pronunciation: number;
  fluency: number;
  overall: string;
  weak_sounds: string[];
} {
  const pronunciation = calculatePronunciationScore(transcription, referenceText);
  const fluency = calculateFluencyScore(transcription, referenceText);
  const overallScore = (pronunciation + fluency) / 2;

  return {
    transcription,
    reference: referenceText,
    pronunciation,
    fluency,
    overall: calculateOverallRating(overallScore),
    weak_sounds: calculateWeakSounds(transcription, referenceText),
  };
}
