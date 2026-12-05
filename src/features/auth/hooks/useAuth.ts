import { useAuthFlowStore } from '../store/auth-flow.store';
import { useCallback, useState } from 'react';
import { signIn, signUp as register } from '../services/auth.service';
import { clearLogoutIntent, restoreApplicationSession, signOutOfApplication } from '../../../../services/session-coordinator';
import { useAuthStore } from '../../../../store/auth.store';
import type { SignUpPayload } from '../../../../types/auth.types';
import { saveProfile } from '../../../../utils/profile';

export function useAuth() {
  const { user, isAuthenticated, isHydrated } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const login = useCallback(async (email: string, password: string) => {
    setIsLoading(true); setError(null);
    try {
      const result = await signIn(email, password);
      await clearLogoutIntent();
      await restoreApplicationSession();
      const state = useAuthStore.getState();
      if (!state.isReady || state.user?.id !== result.id) throw new Error(state.authError ?? 'Session initialization incomplete. Please retry.');
      return result;
    } catch (e) { setError(e instanceof Error ? e.message : 'Sign in failed'); throw e; }
    finally { setIsLoading(false); }
  }, []);
  const signUp = useCallback(async (payload: SignUpPayload) => {
    setIsLoading(true); setError(null);
    try {
      const result = await register(payload);
      if (result.needsEmailConfirmation) {
        useAuthFlowStore.getState().setEmail(payload.email.trim());
        return { ...result.user, needsEmailConfirmation: true };
      }
      await clearLogoutIntent();
      await restoreApplicationSession();
      const state = useAuthStore.getState();
      if (!state.isReady || state.user?.id !== result.user.id) throw new Error(state.authError ?? 'Session initialization incomplete.');
      await saveProfile({ name: payload.fullName, email: payload.email, phone: payload.phone,
        guardianName: payload.guardianName, guardianPhone: payload.guardianPhone,
        guardianRelationship: payload.guardianRelationship, therapistCode: payload.therapistCode,
        role: state.role ?? 'patient', momoName: payload.momoName });
      return { ...result.user, needsEmailConfirmation: false };
    } catch (e) { setError(e instanceof Error ? e.message : 'Sign up failed'); throw e; }
    finally { setIsLoading(false); }
  }, []);
  const logout = useCallback(async () => {
    setIsLoading(true); setError(null);
    try { useAuthFlowStore.getState().clear(); await signOutOfApplication(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Sign out failed. Please retry.'); }
    finally { setIsLoading(false); }
  }, []);
  return { user, isAuthenticated, isHydrated, isLoading, error, login, signUp, logout };
}
