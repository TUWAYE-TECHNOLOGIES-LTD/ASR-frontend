import { useAuthStore } from '../store/auth.store';
import { usePaymentStore } from '../store/payment.store';
import { refreshAccess } from './subscription.service';
import { captureAccount } from './account-storage';
export const DEFAULT_FREE_FEATURES = ['basic_recording', 'luganda_asr'];
export const DEFAULT_PRO_FEATURES = ['unlimited_recordings', 'luganda_asr', 'advanced_speech_scoring',
  'session_history', 'guardian_access', 'assigned_exercises'];
export async function fetchUserFeatures(userId?: string): Promise<string[]> {
  const account = captureAccount();
  if (userId && userId !== account.owner) throw new Error('Account mismatch');
  await refreshAccess();
  account.assertCurrent();
  return usePaymentStore.getState().isPremium ? DEFAULT_PRO_FEATURES : DEFAULT_FREE_FEATURES;
}
export function useFeatureGate(featureKey: string) {
  const userId = useAuthStore(s => s.user?.id);
  const ready = useAuthStore(s => s.isReady);
  const access = usePaymentStore();
  const snapshot = access.snapshot;
  const unexpired = !snapshot?.isPremium || !!snapshot.expiresAt && new Date(snapshot.expiresAt).getTime() > Date.now();
  const verified = ready && access.ownerId === userId && !!snapshot && unexpired && !access.accessError;
  const featuresList = verified && access.isPremium ? DEFAULT_PRO_FEATURES : DEFAULT_FREE_FEATURES;
  return { hasFeature: verified && featuresList.includes(featureKey),
    loading: !verified && !access.accessError, featuresList };
}
