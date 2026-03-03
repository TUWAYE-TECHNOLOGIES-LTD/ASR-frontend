export interface PracticeSession {
  id: string;
  userId: string;
  type: 'sound' | 'word' | 'sentence' | 'breathing' | 'voice';
  score: number;
  attempts: number;
  duration: number;
  createdAt: string;
}

export interface SessionState {
  currentSession: PracticeSession | null;
  score: number;
  attempts: number;
}


export interface TherapyModule {
  id: string;
  title: string;
  icon: any; // We'll map this to MaterialCommunityIcons names
  color: string;
  bgColor: string;
  route: string;
}