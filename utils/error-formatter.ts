/**
 * User-friendly error message formatter.
 * Converts technical stack traces, HTTP codes, and server exception strings
 * into helpful, clear, user-facing error messages with suggested actions.
 */
export function formatUserFriendlyError(rawError: string | null | undefined): string | null {
  if (!rawError) return null;
  const lower = rawError.toLowerCase();

  if (lower.includes("network") || lower.includes("internet") || lower.includes("fetch") || lower.includes("networkerror")) {
    return "No internet connection. Please check your Wi-Fi or cellular network and try again.";
  }

  if (
    lower.includes("cannot reach asr") ||
    lower.includes("timed out") ||
    lower.includes("timeout") ||
    lower.includes("504") ||
    lower.includes("503") ||
    lower.includes("cold starting")
  ) {
    return "The speech server is starting up or taking longer than expected. Please tap record to try again.";
  }

  if (lower.includes("500") || lower.includes("internal server error")) {
    return "Server is temporarily busy. Please wait a few seconds and try again.";
  }

  if (lower.includes("microphone") || lower.includes("permission") || lower.includes("audio recording")) {
    return "Microphone access was not granted. Please enable microphone permissions in your device settings.";
  }

  if (lower.includes("empty") || lower.includes("no speech") || lower.includes("silence")) {
    return "Couldn't hear any speech clearly. Try holding the phone closer and speaking at normal volume.";
  }

  if (rawError.length > 80 || lower.includes("exception") || lower.includes("http")) {
    return "Speech processing encountered a transient error. Please tap to try again.";
  }

  return rawError;
}
