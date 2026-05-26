// Modal Whisper endpoint — ACK-7 Acam Kagimu model
// Using the new transcribe_base64 endpoint for better React Native compatibility
export const API_BASE_URL =
  "https://ack-7--acam-kagimu-whisper-endpoint-transcriber-transcri-1ca5af.modal.run";

// Modal TTS endpoint — Sunbird Spark-TTS-SALT (Ugandan English + Luganda)
// Supports "en" and "lug" (Sunbird speaker 248 per SALT docs)
export const TTS_BASE_URL =
  "https://ack-7--acam-kagimu-whisper-endpoint-tts-synthesize.modal.run";

export const REALTIME_ASR_WS_URL =
  "wss://ack-7--acam-kagimu-whisper-endpoint-realtime-asgi-app.modal.run/ws/transcribe";
export const TRANSLATE_BASE_URL =
  "https://ack-7--acam-kagimu-whisper-endpoint-translator-translate.modal.run";

/** Modal Scorer.score_base64 — transcribe + pronunciation/fluency in one call */
export const SCORE_BASE_URL =
  "https://ack-7--acam-kagimu-whisper-endpoint-scorer-score-base64.modal.run";

// Supabase (set in .env — see .env.example)
const rawSupabaseUrl = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? "").trim();
const rawSupabaseKey = (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "").trim();

const PLACEHOLDER_SUPABASE_HOSTS = [
  "your-project.supabase.co",
  "xxx.supabase.co",
  "example.supabase.co",
];

export const SUPABASE_URL = rawSupabaseUrl;
export const SUPABASE_ANON_KEY = rawSupabaseKey;

export const IS_SUPABASE_CONFIGURED = Boolean(
  SUPABASE_URL &&
    SUPABASE_ANON_KEY &&
    SUPABASE_URL.includes(".supabase.co") &&
    !PLACEHOLDER_SUPABASE_HOSTS.some((host) => SUPABASE_URL.includes(host)),
);

/** Allow login without Supabase during local development only */
export const DEV_AUTH_BYPASS =
  process.env.EXPO_PUBLIC_DEV_AUTH_BYPASS === "true";

export const ENDPOINTS = {
  transcribe: API_BASE_URL,
  tts: TTS_BASE_URL,
  score: SCORE_BASE_URL,
  realtimeTranscribe: REALTIME_ASR_WS_URL,
  translate: TRANSLATE_BASE_URL,
};
