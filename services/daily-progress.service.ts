import { getAttemptHistory, refreshPracticeAttempts } from './practice-attempts.repository';
import { transcriptAverage } from './practice-progress';
import { loadLearningProfile, loadParticipation, getLearningSyncStatus } from '../src/features/learning/services/learning.repository';
import type { LearningProfile, Participation } from '../src/features/learning/model/learning';
import type { AttemptHistory } from '../types/practice-attempt.types';
import { captureAccount } from './account-storage';

export interface DailyProgress {
  minutesPracticed: number; minutesGoal: number; avgScore: number | null;
  tasksDone: number; streakDays: number; progressPercent: number;
  pendingCount: number; syncError: string | null; scoreVersion: string | null;
}
/** Same local calendar, saved activity sources and selected target on Home/Progress.
 * Missing historical durations are never estimated; communication recordings and
 * incomplete practice are excluded. Guided participation is not a speech score.
 */
export function summarizeDailyProgress(history:AttemptHistory,learning:LearningProfile,participation:Participation[],now=Date.now()):DailyProgress {
  const all = history.attempts.filter(a => a.activity === 'practice' && a.completed);
  const day=(time:number)=>new Date(time).toDateString();
  const today = all.filter(a => day(a.createdAt) === day(now));
  const guided=participation.filter(row=>row.audience===learning.audience);
  const guidedToday=guided.filter(row=>day(row.createdAt)===day(now));
  const seconds=today.reduce((sum,a)=>sum+(a.durationSeconds??0),0)+guidedToday.reduce((sum,row)=>sum+row.seconds,0);
  const minutesPracticed=Math.floor(seconds/6)/10;
  const days=new Set([...all,...guided].map(row=>day(row.createdAt)));
  const cursor=new Date(now);let streakDays=0;
  if(!days.has(day(now)))cursor.setDate(cursor.getDate()-1);
  while(days.has(day(cursor.getTime()))){streakDays++;cursor.setDate(cursor.getDate()-1);}
  const score = transcriptAverage(today);
  return { minutesPracticed, minutesGoal: learning.minutes,
    avgScore: score.value, scoreVersion: score.version,
    tasksDone: today.length+guidedToday.length, streakDays,
    progressPercent: Math.min(100,Math.round(seconds/(learning.minutes*60)*100)),
    pendingCount: history.pendingCount, syncError: history.syncError };
}
export async function getDailyProgress(refresh=true):Promise<DailyProgress> {
  const account=captureAccount();
  const [history,learning,participation,sync]=await Promise.all([
    refresh?refreshPracticeAttempts():getAttemptHistory(),loadLearningProfile(),loadParticipation(),getLearningSyncStatus(),
  ]);
  account.assertCurrent();
  const summary=summarizeDailyProgress(history,learning,participation);
  return {...summary,pendingCount:history.pendingCount+sync.pending,syncError:history.syncError||sync.error};
}
