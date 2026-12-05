import { getSupabase } from '../lib/supabase';
import { captureAccount } from './account-storage';
import { usePaymentStore } from '../store/payment.store';
import type { PaymentProvider, PlanType, PremiumDetails } from './payment.service';

export interface AccessSnapshot {
  isPremium: boolean; isTrial: boolean; trialEndsAt: string | null; expiresAt: string | null;
  planType: PlanType; reason: 'premium_active' | 'org_expired' | 'individual_expired' | 'freemium';
  orgName?: string; checkedAt: string;
}
export interface Subscription {
  id: string; userId: string; planType: PlanType; provider: PaymentProvider;
  transactionId: string | null; status: 'trialing' | 'active' | 'manual';
  unlockedAt: string; expiresAt: string | null;
}
export type DetailedSubscriptionInfo = Pick<AccessSnapshot, 'isPremium' | 'reason' | 'orgName'> & { expiresAt?: string };

/** The UI and speech budgets resolve access through the same server function. */
export async function fetchAccessSnapshot(): Promise<AccessSnapshot> {
  const account = captureAccount();
  const client = getSupabase();
  if (!client) throw new Error('Access service is not configured');
  const { data, error } = await client.rpc('get_my_app_access');
  account.assertCurrent();
  if (error || !data || data.user_id !== account.owner || typeof data.is_premium !== 'boolean') {
    throw new Error('Unable to verify subscription access. Please retry.');
  }
  if (data.account_allowed !== true) throw new Error('This account does not have access.');
  return { isPremium: data.is_premium, isTrial: data.is_trial === true,
    trialEndsAt: data.trial_ends_at, expiresAt: data.expires_at,
    planType: data.plan_type === 'organization' ? 'organisation' : 'individual',
    reason: data.reason, orgName: data.org_name ?? undefined, checkedAt: data.checked_at };
}
let request = 0;
let pending: { owner: string; generation: number; promise: Promise<void> } | null = null;
export function refreshAccess(): Promise<void> {
  const account = captureAccount();
  if (pending?.owner === account.owner && pending.generation === account.generation) return pending.promise;
  const ticket = ++request;
  // Avoid turning an already verified same-account plan into "Free" while a
  // foreground refresh is in flight. Failure still revokes it below.
  if (usePaymentStore.getState().ownerId !== account.owner) usePaymentStore.getState().revoke();
  usePaymentStore.setState({ ownerId: account.owner, isSyncing: true, accessError: null });
  const promise = (async () => {
    try {
      const snapshot = await fetchAccessSnapshot();
      account.assertCurrent();
      if (ticket === request) usePaymentStore.getState().setAccess(account.owner, snapshot);
    } catch (error) {
      account.assertCurrent();
      if (ticket === request) usePaymentStore.setState({ snapshot: null, isPremium: false,
        planType: null, premiumDetails: null, isSyncing: false,
        accessError: 'Access could not be verified. Retry when connected.' });
      throw error;
    }
  })();
  pending = { owner: account.owner, generation: account.generation, promise };
  void promise.finally(() => { if (pending?.promise === promise) pending = null; }).catch(() => undefined);
  return promise;
}
export async function fetchActiveSubscription(): Promise<Subscription | null> {
  const account = captureAccount();
  const snapshot = await fetchAccessSnapshot();
  account.assertCurrent();
  return snapshot.isPremium ? { id: account.owner, userId: account.owner,
    planType: snapshot.planType, provider: 'manual', transactionId: null,
    status: snapshot.isTrial ? 'trialing' : 'active', unlockedAt: snapshot.checkedAt,
    expiresAt: snapshot.expiresAt } : null;
}
export function subscriptionToPremiumDetails(sub: Subscription): PremiumDetails {
  return { provider: sub.provider, planType: sub.planType, unlockedAt: sub.unlockedAt,
    transactionId: sub.transactionId ?? undefined };
}
export async function fetchDetailedSubscriptionInfo(): Promise<DetailedSubscriptionInfo> {
  const snapshot = await fetchAccessSnapshot();
  return { ...snapshot, expiresAt: snapshot.expiresAt ?? undefined };
}
export async function revokeSubscription(_id: string): Promise<void> {
  usePaymentStore.getState().revoke(); // Provider cancellation remains a server operation.
}
