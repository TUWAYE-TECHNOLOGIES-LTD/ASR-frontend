import AsyncStorage from "@react-native-async-storage/async-storage";

export const SESSIONS_KEY = "practice_sessions";

export type PracticeSession = {
  id: string;
  type: "sounds" | "words" | "sentences";
  reference: string;
  transcription: string;
  pronunciation: number;
  fluency: number;
  overall: string;
  weak_sounds: string[];
  cue_level?: number;
  language?: string;
  savedAt: number;
};

export async function saveSession(session: Omit<PracticeSession, "id" | "savedAt">): Promise<void> {
  const raw = await AsyncStorage.getItem(SESSIONS_KEY);
  const existing: PracticeSession[] = raw ? JSON.parse(raw) : [];
  const entry: PracticeSession = { ...session, id: Date.now().toString(), savedAt: Date.now() };
  const updated = [entry, ...existing].slice(0, 100);
  await AsyncStorage.setItem(SESSIONS_KEY, JSON.stringify(updated));
}

export async function getSessions(): Promise<PracticeSession[]> {
  const raw = await AsyncStorage.getItem(SESSIONS_KEY);
  return raw ? JSON.parse(raw) : [];
}

export function avgScore(sessions: PracticeSession[]): { pronunciation: number; fluency: number } {
  if (!sessions.length) return { pronunciation: 0, fluency: 0 };
  const valid = sessions.filter(s => !isNaN(s.pronunciation) && !isNaN(s.fluency));
  if (!valid.length) return { pronunciation: 0, fluency: 0 };
  return {
    pronunciation: Math.round(valid.reduce((s, r) => s + (r.pronunciation ?? 0), 0) / valid.length),
    fluency: Math.round(valid.reduce((s, r) => s + (r.fluency ?? 0), 0) / valid.length),
  };
}
