import AsyncStorage from "@react-native-async-storage/async-storage";

const SESSIONS_KEY = "therapy_sessions";

export type ExerciseType =
  | "mouth"
  | "sound"
  | "word"
  | "sentence"
  | "breathing"
  | "voice";

export type TherapySession = {
  id: string;
  exerciseType: ExerciseType;
  exerciseName: string;
  date: string;
  duration: number; // seconds
  score: number; // percentage (0-100)
  transcription?: string;
  completed: boolean;
};

export type SessionStats = {
  totalSessions: number;
  avgScore: number;
  totalDuration: number; // minutes
  completionRate: number; // percentage
  weeklyProgress: number; // sessions this week
  streak: number; // consecutive days
};

// Save a new session
export async function saveSession(
  session: Omit<TherapySession, "id">,
): Promise<void> {
  try {
    const sessions = await getSessions();
    const newSession: TherapySession = {
      ...session,
      id: `session_${Date.now()}`,
    };
    sessions.unshift(newSession); // Add to beginning
    await AsyncStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  } catch (error) {
    console.error("Error saving session:", error);
  }
}

// Get all sessions
export async function getSessions(): Promise<TherapySession[]> {
  try {
    const data = await AsyncStorage.getItem(SESSIONS_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error("Error getting sessions:", error);
    return [];
  }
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

// Calculate session statistics
export async function getSessionStats(): Promise<SessionStats> {
  const sessions = await getSessions();
  const completedSessions = sessions.filter((s) => s.completed);

  if (completedSessions.length === 0) {
    return {
      totalSessions: 0,
      avgScore: 0,
      totalDuration: 0,
      completionRate: 0,
      weeklyProgress: 0,
      streak: 0,
    };
  }

  // Calculate average score
  const totalScore = completedSessions.reduce((sum, s) => sum + s.score, 0);
  const avgScore = Math.round(totalScore / completedSessions.length);

  // Calculate total duration in minutes
  const totalDuration = Math.round(
    completedSessions.reduce((sum, s) => sum + s.duration, 0) / 60,
  );

  // Calculate completion rate
  const completionRate = Math.round(
    (completedSessions.length / sessions.length) * 100,
  );

  // Calculate weekly progress (sessions in last 7 days)
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
  const weeklyProgress = completedSessions.filter(
    (s) => new Date(s.date) >= oneWeekAgo,
  ).length;

  // Calculate streak (consecutive days with practice)
  const streak = calculateStreak(completedSessions);

  return {
    totalSessions: completedSessions.length,
    avgScore,
    totalDuration,
    completionRate,
    weeklyProgress,
    streak,
  };
}

// Calculate consecutive practice days
function calculateStreak(sessions: TherapySession[]): number {
  if (sessions.length === 0) return 0;

  const sortedSessions = sessions.sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );

  const uniqueDays = new Set<string>();
  sortedSessions.forEach((s) => {
    const day = new Date(s.date).toDateString();
    uniqueDays.add(day);
  });

  const days = Array.from(uniqueDays).sort(
    (a, b) => new Date(b).getTime() - new Date(a).getTime(),
  );

  let streak = 0;
  let currentDate = new Date();
  currentDate.setHours(0, 0, 0, 0);

  for (const day of days) {
    const sessionDate = new Date(day);
    sessionDate.setHours(0, 0, 0, 0);

    const diffDays = Math.floor(
      (currentDate.getTime() - sessionDate.getTime()) / (1000 * 60 * 60 * 24),
    );

    if (diffDays === streak) {
      streak++;
      currentDate = sessionDate;
    } else {
      break;
    }
  }

  return streak;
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
