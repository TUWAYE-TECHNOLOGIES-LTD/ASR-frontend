import type { PracticeAttempt } from '../types/practice-attempt.types';

const day = (ts: number) => new Date(ts).toDateString();
export function practiceStreak(attempts: PracticeAttempt[], now = Date.now()): number {
  const days = new Set(attempts.filter(a => a.activity === 'practice' && a.completed).map(a => day(a.createdAt)));
  let count = 0;
  const cursor = new Date(now);
  if (!days.has(day(now))) cursor.setDate(cursor.getDate() - 1);
  while (days.has(day(cursor.getTime()))) { count++; cursor.setDate(cursor.getDate() - 1); }
  return count;
}

/** Average only like-for-like transcript measurements, excluding ratings and old heuristics. */
export function transcriptAverage(attempts: PracticeAttempt[]): { value: number | null; version: string | null } {
  const candidates = attempts.filter(a => a.activity === 'practice' && a.completed &&
    a.measurement.kind === 'transcript_match' && Number.isFinite(a.measurement.value))
    .sort((a,b) => b.createdAt-a.createdAt);
  const version = candidates[0]?.measurement.version ?? null;
  const comparable = candidates.filter(a => a.measurement.version === version);
  return { value: comparable.length ? Math.round(comparable.reduce((sum,a) => sum + a.measurement.value!, 0)/comparable.length) : null, version };
}
