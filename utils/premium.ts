import AsyncStorage from '@react-native-async-storage/async-storage';
import type { MobileMoneyProvider } from '../services/payment.service';

const PREMIUM_KEY = 'premium_status';

export interface PremiumStatus {
    isPremium: boolean;
    unlockedAt: string | null;
    provider: MobileMoneyProvider | null;
    transactionRef: string | null;
}

const DEFAULT_STATUS: PremiumStatus = {
    isPremium: false,
    unlockedAt: null,
    provider: null,
    transactionRef: null,
};

export async function getPremiumStatus(): Promise<PremiumStatus> {
    const raw = await AsyncStorage.getItem(PREMIUM_KEY);
    if (!raw) return DEFAULT_STATUS;
    return { ...DEFAULT_STATUS, ...JSON.parse(raw) };
}

export async function unlockPremium(provider: MobileMoneyProvider, transactionRef: string): Promise<void> {
    const status: PremiumStatus = {
        isPremium: true,
        unlockedAt: new Date().toISOString(),
        provider,
        transactionRef,
    };
    await AsyncStorage.setItem(PREMIUM_KEY, JSON.stringify(status));
}

export async function revokePremium(): Promise<void> {
    await AsyncStorage.removeItem(PREMIUM_KEY);
}
