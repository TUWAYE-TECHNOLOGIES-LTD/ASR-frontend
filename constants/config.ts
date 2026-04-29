// Modal Whisper endpoint — ACK-7 Acam Kagimu model
// Using the new transcribe_base64 endpoint for better React Native compatibility
export const API_BASE_URL =
  "https://ack-7--acam-kagimu-whisper-endpoint-transcriber-transcri-1ca5af.modal.run";

// Modal TTS endpoint — ACK-7 Acam Kagimu model
// Supports "en" (Ugandan English, facebook/mms-tts-eng)
//         "lug" (Luganda, facebook/mms-tts-lug)
export const TTS_BASE_URL =
  "https://ack-7--acam-kagimu-whisper-endpoint-tts-synthesize.modal.run";

export const REALTIME_ASR_WS_URL =
  "wss://ack-7--acam-kagimu-whisper-endpoint-realtime-asgi-app.modal.run/ws/transcribe";
export const TRANSLATE_BASE_URL =
  "https://ack-7--acam-kagimu-whisper-endpoint-translator-translate.modal.run";

export const ENDPOINTS = {
  transcribe: API_BASE_URL,
  tts: TTS_BASE_URL,
  realtimeTranscribe: REALTIME_ASR_WS_URL,
  translate: TRANSLATE_BASE_URL,
};
