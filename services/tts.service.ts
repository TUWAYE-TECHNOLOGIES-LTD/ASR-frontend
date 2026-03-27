// TTS service — calls the Modal MMS-TTS endpoint (bundled in whisper_endpoint.py).
// Supports "en" (Ugandan English, facebook/mms-tts-eng)
//         "lug" (Luganda, facebook/mms-tts-lug)

const MODAL_TTS_URL =
  "https://ack-7--acam-kagimu-whisper-endpoint-tts-synthesize.modal.run"; // update after deploying whisper_endpoint.py

export const ttsService = {
  /**
   * Returns a GET URL that streams WAV audio from the TTS endpoint.
   * expo-audio can play this URL directly without downloading to disk.
   */
  getAudioUrl(text: string, language: "en" | "lug" = "en"): string {
    // URLSearchParams doesn't work in React Native — manually build query string
    const encodedText = encodeURIComponent(text);
    return `${MODAL_TTS_URL}?text=${encodedText}&language=${language}`;
  },
};
