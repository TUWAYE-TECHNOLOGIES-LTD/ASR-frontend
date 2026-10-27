import { create } from 'zustand';
import type { PlanType, PremiumDetails } from '../services/payment.service';
import type { AccessSnapshot } from '../services/subscription.service';

/** Server access is account-bound and deliberately not persisted as a boolean. */
export const usePaymentStore = create<{
  ownerId: string | null; snapshot: AccessSnapshot | null; isPremium: boolean;
  planType: PlanType | null; premiumDetails: PremiumDetails | null;
  isHydrated: boolean; isSyncing: boolean; accessError: string | null;
  setAccess: (ownerId: string, snapshot: AccessSnapshot) => void;
  revoke: () => void;
}>((set) => ({
  ownerId: null, snapshot: null, isPremium: false, planType: null,
  premiumDetails: null, isHydrated: true, isSyncing: false, accessError: null,
  setAccess: (ownerId, snapshot) => set({ ownerId, snapshot, isPremium: snapshot.isPremium,
    planType: snapshot.isPremium ? snapshot.planType : null,
    premiumDetails: snapshot.isPremium ? { provider: 'manual', planType: snapshot.planType,
      unlockedAt: snapshot.checkedAt } : null, isSyncing: false, accessError: null }),
  revoke: () => set({ ownerId: null, snapshot: null, isPremium: false, planType: null,
    premiumDetails: null, isSyncing: false, accessError: null }),
}));
