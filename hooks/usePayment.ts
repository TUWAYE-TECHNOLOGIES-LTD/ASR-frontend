import { useCallback, useEffect, useState } from 'react';
import * as WebBrowser from 'expo-web-browser';
import { initiatePayment, pollPaymentStatus } from '../services/payment.service';
import type { MobileMoneyProvider, PlanType, PaymentStatus } from '../services/payment.service';
import { refreshAccess } from '../services/subscription.service';
import { captureAccount } from '../services/account-storage';
import { useAuthStore } from '../store/auth.store';
import { usePaymentStore } from '../store/payment.store';
import { useFocusEffect } from 'expo-router';

export function usePayment() {
  const userId = useAuthStore(s => s.user?.id);
  const ready = useAuthStore(s => s.isReady);
  const access = usePaymentStore();
  const [status, setStatus] = useState<PaymentStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  // Organization renewal/membership changes must reach every feature screen,
  // not only Settings or the next full login. Concurrent callers share one RPC.
  useFocusEffect(useCallback(() => {
    if (ready && userId) void refreshAccess().catch(() => undefined);
  }, [ready, userId]));
  useEffect(() => {
    if (ready && userId && !access.snapshot && !access.isSyncing && !access.accessError) {
      void refreshAccess().catch(() => undefined);
    }
  }, [ready, userId, access.snapshot, access.isSyncing, access.accessError]);
  const initiateAndPoll = useCallback(async (provider: MobileMoneyProvider, phone: string, amount: number, plan: PlanType) => {
    const account = captureAccount();
    setError(null); setStatus('initiating');
    try {
      const { transactionId, redirectUrl } = await initiatePayment(provider, phone, amount, account.owner, plan);
      account.assertCurrent();
      if (redirectUrl) await WebBrowser.openBrowserAsync(redirectUrl);
      account.assertCurrent(); setStatus('pending');
      const result = await pollPaymentStatus(transactionId);
      account.assertCurrent();
      if (result !== 'success') throw new Error('Payment was not confirmed. Check its status before retrying.');
      await refreshAccess();
      account.assertCurrent();
      if (!usePaymentStore.getState().isPremium) {
        setStatus('pending'); setError('Payment confirmed; access is updating. Refresh your subscription before making another payment.');
        return;
      }
      setStatus('success');
    } catch (e) {
      try { account.assertCurrent(); } catch { return; }
      setStatus('error'); setError(e instanceof Error ? e.message : 'Payment failed');
    }
  }, []);
  const owned = access.ownerId === userId;
  const valid = owned && access.isPremium && !!access.snapshot?.expiresAt &&
    new Date(access.snapshot.expiresAt).getTime() > Date.now();
  const revoke = useCallback(() => { usePaymentStore.getState().revoke(); }, []);
  const reset = useCallback(() => { setStatus('idle'); setError(null); }, []);
  return { isPremium: valid, planType: valid ? access.planType : null,
    premiumDetails: valid ? access.premiumDetails : null, isHydrated: ready,
    isSyncing: access.isSyncing, accessError: access.accessError,
    status, error, initiateAndPoll, revoke, reset };
}
