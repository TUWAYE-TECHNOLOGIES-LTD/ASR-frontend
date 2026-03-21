export interface TranscriptionResult {
  transcription: string;
}

export type RecordingStatus = "idle" | "recording" | "processing" | "done" | "error";