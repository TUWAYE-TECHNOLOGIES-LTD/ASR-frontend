import { getAttemptHistory, newAttemptId, savePracticeAttempt } from '../services/practice-attempts.repository';
import { practiceStreak, transcriptAverage } from '../services/practice-progress';

export type ExerciseType =
  | "mouth"
  | "sound"
  | "word"
  | "sentence"
  | "breathing"
  | "voice";

export type TherapySession = {
  ownerId: string;
  id: string;
  exerciseType: ExerciseType;
  exerciseName: string;
  date: string;
  duration: number; // seconds
  score: number; // percentage (0-100)
  transcription?: string;
  completed: boolean;
  activity?: 'practice' | 'communication';
  language?: string;
  attemptId?: string;
};

export type SessionStats = {
  totalSessions: number;
  avgScore: number | null;
  totalDuration: number; // minutes
  completionRate: number; // percentage
  weeklyProgress: number; // sessions this week
  streak: number; // consecutive days
};

// Save a new session
export async function saveSession(
  session: Omit<TherapySession, "id">,
): Promise<void> {
  await savePracticeAttempt({ schemaVersion: 1, id: session.attemptId ?? newAttemptId(), ownerId: session.ownerId,
    activity: session.activity ?? 'practice', exercise: session.exerciseType,
    reference: session.exerciseName, transcription: session.transcription ?? '', language: session.language ?? 'unknown',
    createdAt: Date.parse(session.date), durationSeconds: session.duration, completed: session.completed,
    measurement: { version: session.exerciseType === 'voice' ? 'self-rating-v1' : 'completion-v1',
      kind: session.exerciseType === 'voice' ? 'self_rating' : 'completion',
      value: session.score, fluencyMeasured: false }, weakSounds: [] });
}

// Get all sessions
export async function getSessions(): Promise<TherapySession[]> {
  return (await getAttemptHistory()).attempts.filter(a => a.activity === 'practice').map(a => ({
    ownerId: a.ownerId, id: a.id, exerciseType: a.exercise as ExerciseType, exerciseName: a.reference,
    date: new Date(a.createdAt).toISOString(), duration: a.durationSeconds ?? 0,
    score: a.measurement.kind === 'transcript_match' ? a.measurement.value ?? NaN : NaN,
    completed: a.completed, transcription: a.transcription,
  }));
}

// Get recent sessions (last N)
export async function getRecentSessions(
  limit: number = 10,
): Promise<TherapySession[]> {
  const sessions = await getSessions();
  return sessions.slice(0, limit);
}

// Get sessions by exercise type
export async function getSessionsByType(
  type: ExerciseType,
): Promise<TherapySession[]> {
  const sessions = await getSessions();
  return sessions.filter((s) => s.exerciseType === type);
}

// Aggregates share the exact measurement grouping and calendar rules used by home.
export async function getSessionStats(): Promise<SessionStats> {
  const history = await getAttemptHistory();
  const all = history.attempts.filter(a => a.activity === 'practice');
  const completed = all.filter(a => a.completed);
  const weekAgo = Date.now() - 7 * 86400000;
  return {
    totalSessions: completed.length,
    avgScore: transcriptAverage(completed).value,
    totalDuration: Math.round(completed.reduce((sum,a) => sum + (a.durationSeconds ?? 0),0)/60),
    completionRate: all.length ? Math.round(completed.length/all.length*100) : 0,
    weeklyProgress: completed.filter(a => a.createdAt >= weekAgo).length,
    streak: practiceStreak(completed),
  };
}
// Get exercise name from type
export function getExerciseName(type: ExerciseType): string {
  const names: Record<ExerciseType, string> = {
    mouth: "Mouth Exercises",
    sound: "Sound Practice",
    word: "Word Practice",
    sentence: "Sentence Practice",
    breathing: "Breathing Exercise",
    voice: "Voice Recording",
  };
  return names[type];
}
