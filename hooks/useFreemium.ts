import { useCallback, useEffect, useState } from 'react';
import { usePayment } from './usePayment';
import { usePaymentStore } from '../store/payment.store';
import { useAuthStore } from '../store/auth.store';
import { accountStorage } from '../services/account-storage';

const FREE_EXERCISE_KEY = 'tuwaye_free_exercise_v1';
export const FREE_PHRASE_LIMIT = 5;
export type FreemiumStatus = 'premium' | 'trial' | 'trial_expired' | 'loading';
export type FreemiumReason = 'premium_active' | 'trial_active' | 'freemium_active' |
  'phrase_limit_reached' | 'individual_expired' | 'org_expired';
export type ExerciseType = 'sound' | 'word' | 'sentence' | 'breathing' | 'voice' | 'mouth';

/** Trial and subscription come from the same RPC as backend admission, never device time of first launch. */
export function useFreemium() {
  const payment = usePayment();
  const userId = useAuthStore(s => s.user?.id);
  const generation = useAuthStore(s => s.generation);
  const access = usePaymentStore();
  const snapshot = access.ownerId === userId ? access.snapshot : null;
  const [choice, setChoice] = useState<{ generation: number; type: ExerciseType | null } | null>(null);
  useEffect(() => {
    if (!userId) return;
    const storage = accountStorage();
    void storage.getItem(FREE_EXERCISE_KEY).then(value => {
      storage.assertCurrent();
      setChoice({ generation, type: value as ExerciseType | null });
    }).catch(() => undefined);
  }, [userId, generation]);
  const freeExerciseType = choice?.generation === generation ? choice.type : null;
  const status: FreemiumStatus = !snapshot ? 'loading' : payment.isPremium ?
    snapshot.isTrial ? 'trial' : 'premium' : 'trial_expired';
  // Unknown access never grants premium work. Basic communication remains available.
  const hasFullAccess = payment.isPremium;
  const reason: FreemiumReason | undefined = status === 'loading' ? undefined : status === 'trial' ? 'trial_active' : payment.isPremium ? 'premium_active' :
    snapshot?.reason === 'org_expired' ? 'org_expired' : snapshot?.reason === 'individual_expired' ? 'individual_expired' : 'freemium_active';
  const setFreeExercise = useCallback(async (type: ExerciseType) => {
    const storage = accountStorage();
    await storage.setItem(FREE_EXERCISE_KEY, type);
    setChoice({ generation: storage.generation, type });
  }, []);
  const resetFreeExercise = useCallback(async () => {
    const storage = accountStorage();
    await storage.removeItem(FREE_EXERCISE_KEY);
    setChoice({ generation: storage.generation, type: null });
  }, []);
  const canAccessExercise = useCallback((type: ExerciseType) => hasFullAccess ||
    (status !== 'loading' && (!freeExerciseType || freeExerciseType === type)), [hasFullAccess, status, freeExerciseType]);
  const canSavePhrase = useCallback((count: number) => hasFullAccess || count < FREE_PHRASE_LIMIT, [hasFullAccess]);
  return { status, reason, orgName: snapshot?.orgName, isPremium: payment.isPremium,
    isTrialActive: status === 'trial', trialDaysLeft: status === 'trial' && snapshot?.trialEndsAt ?
      Math.max(0, Math.ceil((new Date(snapshot.trialEndsAt).getTime() - Date.now()) / 86400000)) : 0,
    trialStartDate: snapshot?.trialEndsAt ? new Date(new Date(snapshot.trialEndsAt).getTime() - 14*86400000).toISOString() : null,
    hasFullAccess, freeExerciseType, canAccessExercise, setFreeExercise, resetFreeExercise, canSavePhrase,
    initTrial: async () => { /* Server owns trial creation; compatibility no-op. */ } };
}
