import { api } from "./api";
import { languageStore } from "../store/language.store";

const MODAL_ASR_URL =
  "https://ack-7--acam-kagimu-whisper-endpoint-transcriber-transcribe.modal.run";

export const asrService = {
  async uploadAudio(audioUri: string): Promise<{ transcription: string }> {
    const language = languageStore.getState().language;

    const formData = new FormData();
    formData.append("wav", {
      uri: audioUri,
      type: "audio/wav",
      name: "recording.wav",
    } as any);
    formData.append("language", language);

    const response = await fetch(MODAL_ASR_URL, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const body = await response.text().catch(() => "");
      console.error("ASR error body:", body);
      throw new Error(`Transcription failed: ${response.status} — ${body}`);
    }

    const data = await response.json();
    if (data.error) {
      console.error("ASR server error:", data.error);
      throw new Error(data.error);
    }
    // Handle both { text: "..." } and { transcription: "..." } response shapes
    return { transcription: data.transcription ?? data.text ?? "" };
  },

  async getScore(transcription: string, expected: string) {
    return api.request("/asr/score", {
      method: "POST",
      body: JSON.stringify({ transcription, expected }),
    });
  },
};
