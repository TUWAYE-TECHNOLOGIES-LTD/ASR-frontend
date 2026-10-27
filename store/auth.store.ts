import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { AuthUser } from "../types/auth.types";

const AUTH_STORAGE_KEY = "tuwaye_auth_v1";

// Safe storage that works on both native and web/SSR
const safeStorage =
  Platform.OS === "web"
    ? {
      getItem: async (key: string) => {
        if (typeof window === "undefined") return null;
        return window.localStorage.getItem(key);
      },
      setItem: async (key: string, value: string) => {
        if (typeof window === "undefined") return;
        window.localStorage.setItem(key, value);
      },
      removeItem: async (key: string) => {
        if (typeof window === "undefined") return;
        window.localStorage.removeItem(key);
      },
    }
    : AsyncStorage;

type AuthState = {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isHydrated: boolean;
  isReady: boolean;
  role: string | null;
  authError: string | null;
  generation: number;
  setUser: (user: AuthUser | null) => void;
  setHydrated: (value: boolean) => void;
  logout: () => void;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      isHydrated: false,
      isReady: false,
      role: null,
      authError: null,
      generation: 0,
      setUser: (user) => set((state) => ({
        user, isAuthenticated: user !== null,
        ...(state.user?.id !== user?.id ? {
          generation: state.generation + 1, role: null, isReady: false, authError: null,
        } : {}),
      })),
      setHydrated: (value) => set({ isHydrated: value }),
      logout: () => set((state) => ({ user: null, isAuthenticated: false, role: null,
        isReady: true, authError: null, generation: state.generation + 1 })),
    }),
    {
      name: AUTH_STORAGE_KEY,
      storage: createJSONStorage(() => safeStorage),
      // Supabase owns persisted credentials. An old UI snapshot is never authentication.
      partialize: () => ({}),
      merge: (_persisted, current) => current,
      onRehydrateStorage: () => (state, _error) => {
        if (state) {
          state.setHydrated(true);
        } else {
          useAuthStore.setState({ isHydrated: true });
        }
      },
    },
  ),
);

/** @deprecated Use useAuthStore — kept for any legacy imports */
export const authStore = {
  getState: () => useAuthStore.getState(),
  setUser: (user: AuthUser) => useAuthStore.getState().setUser(user),
  setToken: (_token: string) => {
    /* Supabase manages tokens internally */
  },
  logout: () => useAuthStore.getState().logout(),
};
