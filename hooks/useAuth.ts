import { useCallback, useEffect, useState } from "react";
import {
  restoreSession,
  signIn as authSignIn,
  signOut as authSignOut,
  signUp as authSignUp,
} from "../services/auth.service";
import { recordingsRepository } from "../services/recordings.repository";
import { useAuthStore } from "../store/auth.store";
import type { SignUpPayload } from "../types/auth.types";
import { clearProfileCache, refreshProfileFromServer } from "../utils/profile";

export function useAuth() {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const setUser = useAuthStore((s) => s.setUser);
  const logoutStore = useAuthStore((s) => s.logout);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!isHydrated) return;
      if (isAuthenticated) return;
      try {
        const sessionUser = await restoreSession();
        if (!cancelled && sessionUser) setUser(sessionUser);
      } catch {
        // Session restore is best-effort
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isHydrated, isAuthenticated, setUser]);

  const login = useCallback(
    async (email: string, password: string) => {
      setIsLoading(true);
      setError(null);
      try {
        const authUser = await authSignIn(email, password);
        setUser(authUser);
        await refreshProfileFromServer().catch(() => {});
        recordingsRepository.syncPending().catch(() => {});
        return authUser;
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "Sign in failed.";
        setError(message);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [setUser],
  );

  const signUp = useCallback(
    async (payload: SignUpPayload) => {
      setIsLoading(true);
      setError(null);
      try {
        const { user: authUser } = await authSignUp(payload);
        setUser(authUser);
        await refreshProfileFromServer().catch(() => {});
        recordingsRepository.syncPending().catch(() => {});
        return authUser;
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "Sign up failed.";
        setError(message);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [setUser],
  );

  const logout = useCallback(async () => {
    setIsLoading(true);
    try {
      await authSignOut();
    } finally {
      logoutStore();
      await clearProfileCache().catch(() => {});
      setIsLoading(false);
    }
  }, [logoutStore]);

  return {
    user,
    isAuthenticated,
    isHydrated,
    isLoading,
    error,
    login,
    signUp,
    logout,
  };
}
