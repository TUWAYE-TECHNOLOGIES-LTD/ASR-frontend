import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { PlanType, PremiumDetails } from '../services/payment.service';

const PAYMENT_STORAGE_KEY = 'tuwaye_premium_v1';

const safeStorage =
  Platform.OS === 'web'
    ? {
        getItem: async (key: string) => {
          if (typeof window === 'undefined') return null;
          return window.localStorage.getItem(key);
        },
        setItem: async (key: string, value: string) => {
          if (typeof window === 'undefined') return;
          window.localStorage.setItem(key, value);
        },
        removeItem: async (key: string) => {
          if (typeof window === 'undefined') return;
          window.localStorage.removeItem(key);
        },
      }
    : AsyncStorage;

type PaymentState = {
  isPremium: boolean;
  planType: PlanType | null;
  premiumDetails: PremiumDetails | null;
  isHydrated: boolean;
  setHydrated: (value: boolean) => void;
  unlock: (details: PremiumDetails) => void;
  revoke: () => void;
};

export const usePaymentStore = create<PaymentState>()(
  persist(
    (set) => ({
      isPremium: false,
      planType: null,
      premiumDetails: null,
      isHydrated: false,
      setHydrated: (value) => set({ isHydrated: value }),
      unlock: (details) => set({ isPremium: true, planType: details.planType, premiumDetails: details }),
      revoke: () => set({ isPremium: false, planType: null, premiumDetails: null }),
    }),
    {
      name: PAYMENT_STORAGE_KEY,
      storage: createJSONStorage(() => safeStorage),
      partialize: (state) => ({
        isPremium: state.isPremium,
        planType: state.planType,
        premiumDetails: state.premiumDetails,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.setHydrated(true);
        } else {
          usePaymentStore.setState({ isHydrated: true });
        }
      },
    },
  ),
);
