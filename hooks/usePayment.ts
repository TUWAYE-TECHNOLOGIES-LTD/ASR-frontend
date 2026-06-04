import { useCallback, useState } from 'react';
import {
    initiatePayment,
    MobileMoneyProvider,
    PaymentStatus,
    PlanType,
    pollPaymentStatus,
    PremiumDetails,
} from '../services/payment.service';
import { usePaymentStore } from '../store/payment.store';

interface UsePaymentReturn {
  isPremium: boolean;
  planType: PlanType | null;
  premiumDetails: PremiumDetails | null;
  isHydrated: boolean;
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

  const [status, setStatus] = useState<PaymentStatus>('idle');
  const [error, setError] = useState<string | null>(null);

  const initiateAndPoll = useCallback(
    async (provider: MobileMoneyProvider, phone: string, amount: number, plan: PlanType) => {
      setError(null);
      setStatus('initiating');
      try {
        const { transactionId } = await initiatePayment(provider, phone, amount);
        setStatus('pending');
        const result = await pollPaymentStatus(transactionId);
        if (result === 'success') {
          const details: PremiumDetails = {
            provider,
            planType: plan,
            unlockedAt: new Date().toISOString(),
            transactionId,
          };
          unlock(details);
          setStatus('success');
        } else {
          setStatus('failed');
          setError('Payment was not confirmed. Please try again.');
        }
      } catch (err) {
        setStatus('error');
        setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
      }
    },
    [unlock],
  );

  const revoke = useCallback(() => {
    revokeStore();
    setStatus('idle');
    setError(null);
  }, [revokeStore]);

  const reset = useCallback(() => {
    setStatus('idle');
    setError(null);
  }, []);

  return { isPremium, planType, premiumDetails, isHydrated, status, error, initiateAndPoll, revoke, reset };
}
