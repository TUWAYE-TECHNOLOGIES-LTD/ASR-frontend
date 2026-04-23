/**
 * Text cleanup utilities for transcribed content
 * Supports users with speech impairments
 */

/**
 * Remove consecutive repeated words from text
 *
 * Examples:
 * - "hello hello world" → "hello world"
 * - "the the cat sat" → "the cat sat"
 * - "a a a a" → "a"
 * - "the cat the cat" → "the cat the cat" (not consecutive, kept as-is)
 *
 * @param text - Text to clean
 * @returns Text with consecutive repeated words removed
 */
export function removeRepeatedWords(text: string): string {
  if (!text || !text.trim()) {
    return text;
  }

  const words = text.toLowerCase().split(/\s+/);
  if (words.length <= 1) {
    return text;
  }

  const cleaned: string[] = [words[0]];
  for (let i = 1; i < words.length; i++) {
    // Only add if different from the last word
    if (words[i] !== cleaned[cleaned.length - 1]) {
      cleaned.push(words[i]);
    }
  }

  const result = cleaned.join(" ");

  // Only log if changes were made
  if (result !== text.toLowerCase()) {
    console.log(
      `[Text Cleanup] Removed repeated words: "${text}" → "${result}"`,
    );
  }

  return result;
}

/**
 * Clean transcribed text for display
 * Applies all cleanup filters
 *
 * @param transcribedText - Raw transcription from Whisper
 * @returns Cleaned text suitable for display
 */
export function cleanTranscription(transcribedText: string): string {
  if (!transcribedText) return "";

  let cleaned = transcribedText;

  // Remove repeated words
  cleaned = removeRepeatedWords(cleaned);

  // Trim whitespace
  cleaned = cleaned.trim();

  return cleaned;
}
