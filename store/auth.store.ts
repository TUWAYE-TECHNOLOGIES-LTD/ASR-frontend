import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { AuthUser } from "../types/auth.types";

const AUTH_STORAGE_KEY = "tuwaye_auth_v1";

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
      storage: createJSONStorage(() => AsyncStorage),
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
