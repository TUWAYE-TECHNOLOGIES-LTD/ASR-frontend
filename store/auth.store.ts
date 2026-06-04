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
      setUser: (user) =>
        set({ user, isAuthenticated: user !== null }),
      setHydrated: (value) => set({ isHydrated: value }),
      logout: () => set({ user: null, isAuthenticated: false }),
    }),
    {
      name: AUTH_STORAGE_KEY,
      storage: createJSONStorage(() => safeStorage),
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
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
