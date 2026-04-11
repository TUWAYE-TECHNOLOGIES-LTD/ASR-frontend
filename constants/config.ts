// Modal Whisper endpoint — ACK-7 Acam Kagimu model
// Using the new transcribe_base64 endpoint for better React Native compatibility
export const API_BASE_URL =
  "https://ack-7--acam-kagimu-whisper-endpoint-transcriber-transcri-1ca5af.modal.run";

// Modal TTS endpoint — ACK-7 Acam Kagimu model
// Supports "en" (Ugandan English, facebook/mms-tts-eng)
//         "lug" (Luganda, facebook/mms-tts-lug)
export const TTS_BASE_URL =
  "https://ack-7--acam-kagimu-whisper-endpoint-tts-synthesize.modal.run";

export const ENDPOINTS = {
  transcribe: API_BASE_URL,
  tts: TTS_BASE_URL,
};
