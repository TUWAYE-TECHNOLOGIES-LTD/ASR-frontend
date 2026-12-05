/** Build-time capabilities. Enable translation only after the backend rights gate is enabled. */
export const SPEECH_POLICY = {
  translationEnabled: process.env.EXPO_PUBLIC_TRANSLATION_ENABLED === 'true',
  prefetchEnabled: process.env.EXPO_PUBLIC_TTS_PREFETCH_ENABLED === 'true',
  voiceVersion: (process.env.EXPO_PUBLIC_TTS_VOICE_VERSION ?? 'voice-policy-v1').trim() || 'voice-policy-v1',
  recordingLimitMs: 29000, // Margin below Modal's 30-second decoded-audio limit.
  translationDebounceMs: 500,
  cacheMaxBytes: 48 * 1024 * 1024,
  cacheMaxEntries: 80,
  cacheTtlMs: 7 * 86400000,
} as const;

export function backendLanguage(lang: string): 'en' | 'lug' | 'sw' {
  const code = lang.trim().toLowerCase();
  return ['lg','lug','luganda'].includes(code) ? 'lug' : ['sw','swa','kiswahili','swahili'].includes(code) ? 'sw' : 'en';
}

/** Do not expose backend response bodies, stack traces or speech text in request errors. */
export function speechFailureMessage(status: number): string {
  if (status===401) return 'Your session has expired. Please sign in again.';
  if (status===403) return 'This speech feature is unavailable for your current account access.';
  if (status===429) return 'The speech request limit has been reached. Please try again later.';
  if (status===413 || status===422) return 'This audio or message could not be processed. Try a shorter recording or message.';
  return 'Speech processing is temporarily unavailable. Please retry.';
}
