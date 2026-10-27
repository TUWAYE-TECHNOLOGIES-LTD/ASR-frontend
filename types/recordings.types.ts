/** Where in the app the recording was captured */
export type RecordingSource =
  | "lets_talk"
  | "practice_sound"
  | "practice_word"
  | "practice_sentence"
  | "practice_voice"
  | "practice_mouth"
  | "practice_music"
  | "other";

export type SpeechRecording = {
  id: string;
  userId: string | null;
  source: RecordingSource;
  transcription: string;
  referenceText?: string;
  language: "en" | "lug" | "sw";
  durationSeconds?: number;
  pronunciation?: number;
  fluency?: number;
  overallLabel?: string;
  rating?: number;
  weakSounds?: string[];
  /** Stable path under app documents (always playable offline) */
  localAudioUri: string;
  /** Supabase Storage object key after upload, e.g. {userId}/{id}.m4a */
  remoteAudioPath?: string;
  mimeType: string;
  sizeBytes?: number;
  createdAt: number;
  syncedAt?: number;
  syncError?: string;
  deletedAt?: number;
  retryCount?: number;
  nextRetryAt?: number;
  scoreVersion?: string;
  measurement?: string;
  transcriptAccuracy?: number;
  fluencyMeasured?: boolean;
};

export type SaveRecordingInput = {
  id?: string;
  /** Owner of the screen/attempt that created this audio. */
  ownerId: string;
  audioUri: string;
  transcription: string;
  source: RecordingSource;
  referenceText?: string;
  language?: "en" | "lug" | "sw";
  durationSeconds?: number;
  pronunciation?: number;
  fluency?: number;
  overallLabel?: string;
  rating?: number;
  weakSounds?: string[];
  scoreVersion?: string;
  measurement?: string;
  transcriptAccuracy?: number;
  fluencyMeasured?: boolean;
};
