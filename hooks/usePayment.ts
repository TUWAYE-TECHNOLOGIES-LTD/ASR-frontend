import { useCallback, useEffect, useRef, useState } from 'react';
import {
  initiatePayment,
  MobileMoneyProvider,
  PaymentStatus,
  PlanType,
  pollPaymentStatus,
  PremiumDetails,
  PLAN_PRICES,
} from '../services/payment.service';
import {
  expireSubscription,
  fetchActiveSubscription,
  revokeSubscription,
  saveSubscription,
  subscriptionToPremiumDetails,
} from '../services/subscription.service';
import { scheduleRenewalReminder, cancelRenewalReminder } from '../services/notification.service';
import { useAuthStore } from '../store/auth.store';
import { usePaymentStore } from '../store/payment.store';

interface UsePaymentReturn {
  isPremium: boolean;
  planType: PlanType | null;
  premiumDetails: PremiumDetails | null;
  isHydrated: boolean;
  isSyncing: boolean;
  status: PaymentStatus;
  error: string | null;
  initiateAndPoll: (provider: MobileMoneyProvider, phone: string, amount: number, plan: PlanType) => Promise<void>;
  revoke: () => void;
  reset: () => void;
}

export function usePayment(): UsePaymentReturn {
  const isPremium = usePaymentStore((s) => s.isPremium);
  const planType = usePaymentStore((s) => s.planType);
  const premiumDetails = usePaymentStore((s) => s.premiumDetails);
  const isHydrated = usePaymentStore((s) => s.isHydrated);
  const unlock = usePaymentStore((s) => s.unlock);
  const revokeStore = usePaymentStore((s) => s.revoke);

  const userId = useAuthStore((s) => s.user?.id);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const [status, setStatus] = useState<PaymentStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const syncedRef = useRef(false);

  // Keep the local expiry and reminder state aligned with active premium details.
  useEffect(() => {
    if (!isPremium || !premiumDetails?.expiresAt) return;

    const expiryDate = new Date(premiumDetails.expiresAt);
    if (expiryDate < new Date()) {
      (async () => {
        try {
          const sub = await fetchActiveSubscription();
          if (sub) await expireSubscription(sub.id);
        } catch {
          // Ignore remote expiry errors; local fallback will revoke premium.
        }
        cancelRenewalReminder();
        revokeStore();
      })();
      return;
    }

    scheduleRenewalReminder(premiumDetails.expiresAt, PLAN_PRICES[planType ?? 'individual']);
    return () => {
      cancelRenewalReminder();
    };
  }, [isPremium, premiumDetails?.expiresAt, planType, revokeStore]);

  // On mount (after hydration): sync subscription status from Supabase.
  // This ensures premium state is restored even after a reinstall.
  useEffect(() => {
    if (!isHydrated || !isAuthenticated || syncedRef.current) return;
    syncedRef.current = true;

    (async () => {
      setIsSyncing(true);
      try {
        const sub = await fetchActiveSubscription();
        if (sub) {
          unlock(subscriptionToPremiumDetails(sub));
        } else if (isPremium) {
          // Local says premium but cloud has no record — revoke locally
          revokeStore();
        }
      } catch {
        // Network unavailable — trust local cache
      } finally {
        setIsSyncing(false);
      }
    })();
  }, [isHydrated, isAuthenticated, isPremium, unlock, revokeStore]);

  const initiateAndPoll = useCallback(
    async (provider: MobileMoneyProvider, phone: string, amount: number, plan: PlanType) => {
      setError(null);
      setStatus('initiating');
      try {
        const { transactionId } = await initiatePayment(provider, phone, amount);
        setStatus('pending');
        const result = await pollPaymentStatus(transactionId);

        if (result === 'success') {
          const unlockedAt = new Date().toISOString();
          const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
          const details: PremiumDetails = {
            provider,
            planType: plan,
            unlockedAt,
            expiresAt,
            transactionId,
          };

          // 1. Update local store immediately (instant UI feedback)
          unlock(details);
          setStatus('success');

          // 2. Persist to Supabase in the background
          if (userId) {
            saveSubscription(details, userId).catch((err) =>
              console.warn('[subscription] background save failed:', err),
            );
          }
        } else {
          setStatus('failed');
          setError('Payment was not confirmed. Please try again.');
        }
      } catch (err) {
        setStatus('error');
        setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
      }
    },
    [unlock, userId],
  );

  const revoke = useCallback(async () => {
    revokeStore();
    cancelRenewalReminder();
    setStatus('idle');
    setError(null);

    // Also revoke in Supabase
    if (userId) {
      try {
        const sub = await fetchActiveSubscription();
        if (sub) await revokeSubscription(sub.id);
      } catch {
        console.warn('[subscription] remote revoke failed');
      }
    }
  }, [revokeStore, userId]);

  const reset = useCallback(() => {
    setStatus('idle');
    setError(null);
  }, []);

  return { isPremium, planType, premiumDetails, isHydrated, isSyncing, status, error, initiateAndPoll, revoke, reset };
}
