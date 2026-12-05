/** Durable metadata; speech audio remains in the separate recording repository. */
export type ExerciseKind = 'sound' | 'word' | 'sentence' | 'mouth' | 'voice' | 'breathing' | 'music';
export type AttemptMeasurement = {
  version: string;
  kind: 'transcript_match' | 'self_rating' | 'completion' | 'legacy_unversioned' | 'unscored';
  value: number | null;
  fluencyMeasured: boolean;
};
export type PracticeAttempt = {
  schemaVersion: 1;
  id: string;
  ownerId: string;
  activity: 'practice' | 'communication';
  exercise: ExerciseKind;
  reference: string;
  transcription: string;
  language: string;
  createdAt: number;
  durationSeconds: number | null;
  completed: boolean;
  measurement: AttemptMeasurement;
  weakSounds: string[];
  legacy?: { source: string; id: string };
};
export type AttemptRecord = {
  attempt: PracticeAttempt;
  deletedAt?: number;
  syncedAt?: number;
  retries: number;
  nextRetryAt: number;
  syncError?: string;
};
export type AttemptHistory = {
  attempts: PracticeAttempt[];
  pendingCount: number;
  syncError: string | null;
  lastRefreshedAt: number | null;
};
