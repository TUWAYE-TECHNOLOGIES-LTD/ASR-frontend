import { accountStorage } from '../services/account-storage';

export const RATINGS_KEY = "speech_ratings";

export type SpeechRating = {
  id: string;
  text: string;
  rating: number; // 1-5
  savedAt: number;
};

export async function saveRating(text: string, rating: number): Promise<void> {
  const AsyncStorage = accountStorage();
  const raw = await AsyncStorage.getItem(RATINGS_KEY);
  const existing: SpeechRating[] = raw ? JSON.parse(raw) : [];
  const entry: SpeechRating = {
    id: Date.now().toString(),
    text: text.trim(),
    rating,
    savedAt: Date.now(),
  };
  const updated = [entry, ...existing].slice(0, 50); // keep last 50
  await AsyncStorage.setItem(RATINGS_KEY, JSON.stringify(updated));
}

export async function getRatings(): Promise<SpeechRating[]> {
  const AsyncStorage = accountStorage();
  const raw = await AsyncStorage.getItem(RATINGS_KEY);
  return raw ? JSON.parse(raw) : [];
}

export function averageRating(ratings: SpeechRating[]): number {
  if (!ratings.length) return 0;
  return ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length;
}
