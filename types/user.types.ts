export interface User {
  id: string;
  email: string;
  name: string;
  role: 'patient' | 'therapist' | 'guardian';
  createdAt: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
}
