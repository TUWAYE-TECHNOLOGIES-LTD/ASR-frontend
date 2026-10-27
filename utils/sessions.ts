import { getAttemptHistory, newAttemptId, savePracticeAttempt } from '../services/practice-attempts.repository';
import type { PracticeAttempt } from '../types/practice-attempt.types';

export const SESSIONS_KEY = "practice_sessions";

export type PracticeSession = {
  ownerId: string;
  id: string;
  type: "sounds" | "words" | "sentences" | "mouth" | "voice" | "breathing" | "music";
  reference: string;
  transcription: string;
  pronunciation: number;
  fluency: number;
  overall: string;
  weak_sounds: string[];
  cue_level?: number;
  language?: string;
  savedAt: number;
  scoreVersion?: string;
  measurement?: string;
  transcriptAccuracy?: number;
  fluencyMeasured?: boolean;
  durationSeconds?: number;
  completed?: boolean;
};

export async function saveSession(session: Omit<PracticeSession, "id" | "savedAt">): Promise<void> {
  await savePracticeAttempt({ schemaVersion: 1, id: newAttemptId(), ownerId: session.ownerId,
    activity: 'practice', exercise: session.type.replace(/s$/, '') as PracticeAttempt['exercise'],
    reference: session.reference, transcription: session.transcription, language: session.language ?? 'unknown',
    createdAt: Date.now(), durationSeconds: session.durationSeconds ?? null, completed: true,
    measurement: { version: session.scoreVersion ?? 'legacy-unversioned',
      kind: session.scoreVersion && ['transcript_match','experimental_transcript_match'].includes(session.measurement ?? '') ? 'transcript_match' : 'legacy_unversioned',
      value: session.transcriptAccuracy ?? session.pronunciation, fluencyMeasured: session.fluencyMeasured === true },
    weakSounds: session.weak_sounds });
}

/** Compatibility projection: all history screens read the same canonical attempts. */
export function attemptToSession(attempt: PracticeAttempt): PracticeSession {
  const measured = attempt.measurement.kind === 'transcript_match';
  return { ownerId: attempt.ownerId, id: attempt.id,
    type: (['sound','word','sentence'].includes(attempt.exercise) ? `${attempt.exercise}s` : attempt.exercise) as PracticeSession['type'],
    reference: attempt.reference, transcription: attempt.transcription, language: attempt.language,
    pronunciation: measured ? attempt.measurement.value ?? NaN : NaN, fluency: NaN,
    overall: measured ? 'Experimental transcript match' : 'No comparable speech score',
    weak_sounds: attempt.weakSounds, savedAt: attempt.createdAt,
    scoreVersion: attempt.measurement.version, measurement: attempt.measurement.kind,
    transcriptAccuracy: measured ? attempt.measurement.value ?? undefined : undefined,
    fluencyMeasured: false, completed: attempt.completed, durationSeconds: attempt.durationSeconds ?? undefined };
}
export async function getSessions(): Promise<PracticeSession[]> {
  return (await getAttemptHistory()).attempts.filter(a => a.activity === 'practice').map(attemptToSession);
}

export function avgScore(sessions: PracticeSession[]): { pronunciation: number; fluency: number } {
  if (!sessions.length) return { pronunciation: NaN, fluency: NaN };
  const latest = sessions.find(s => s.measurement === 'transcript_match' && Number.isFinite(s.pronunciation));
  const valid = sessions.filter(s => s.measurement === 'transcript_match' && s.scoreVersion === latest?.scoreVersion && Number.isFinite(s.pronunciation));
  if (!valid.length) return { pronunciation: NaN, fluency: NaN };
  return {
    pronunciation: Math.round(valid.reduce((s, r) => s + (r.pronunciation ?? 0), 0) / valid.length),
    fluency: NaN, // The current transcript scorer does not measure acoustic fluency.
  };
}
