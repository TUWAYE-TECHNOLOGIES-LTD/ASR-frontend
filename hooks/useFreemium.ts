/**
 * useFreemium — central freemium logic for Tuwaye AI
 *
 * Rules:
 * - Free trial: all premium features unlocked for 7 days from first app open
 * - After trial, free users get 1 exercise type per session (practice hub)
 * - Let's Talk phrases capped at 5 stored phrases for free users
 * - Feedback screen and session-review are premium-only
 * - Organisation plan required for multi-patient features
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import { usePayment } from './usePayment';

const TRIAL_START_KEY = 'tuwaye_trial_start_v1';
const FREE_EXERCISE_KEY = 'tuwaye_free_exercise_v1'; // which exercise type the free user picked this session
const TRIAL_DAYS = 7;
export const FREE_PHRASE_LIMIT = 5;

export type FreemiumStatus =
    | 'premium'       // paid subscriber
    | 'trial'         // within 7-day free trial
    | 'trial_expired' // trial ended, no subscription
    | 'loading';      // still resolving

export type ExerciseType = 'sound' | 'word' | 'sentence' | 'breathing' | 'voice' | 'mouth';

export interface FreemiumState {
    status: FreemiumStatus;
    isPremium: boolean;
    isTrialActive: boolean;
    trialDaysLeft: number;
    trialStartDate: string | null;
    /** Whether the user has full access (premium OR active trial) */
    hasFullAccess: boolean;
    /** The one free exercise type the user picked (free tier only) */
    freeExerciseType: ExerciseType | null;
    /** Can a free user access this exercise? Returns true for premium/trial users always */
    canAccessExercise: (type: ExerciseType) => boolean;
    /** Lock in the free user's exercise choice for this session */
    setFreeExercise: (type: ExerciseType) => Promise<void>;
    /** Reset free exercise choice (e.g. on new day) */
    resetFreeExercise: () => Promise<void>;
    /** Whether the user can save more phrases in Let's Talk */
    canSavePhrase: (currentCount: number) => boolean;
    /** Initialise trial on first launch */
    initTrial: () => Promise<void>;
}

export function useFreemium(): FreemiumState {
    const { isPremium, isHydrated } = usePayment();

    const [trialStart, setTrialStart] = useState<string | null>(null);
    const [freeExerciseType, setFreeExerciseType] = useState<ExerciseType | null>(null);
    const [loaded, setLoaded] = useState(false);

    // Load persisted values
    useEffect(() => {
        (async () => {
            const [ts, fe] = await Promise.all([
                AsyncStorage.getItem(TRIAL_START_KEY),
                AsyncStorage.getItem(FREE_EXERCISE_KEY),
            ]);
            setTrialStart(ts);
            setFreeExerciseType((fe as ExerciseType | null));
            setLoaded(true);
        })();
    }, []);

    const status: FreemiumStatus = (() => {
        if (!isHydrated || !loaded) return 'loading';
        if (isPremium) return 'premium';
        if (!trialStart) return 'trial'; // hasn't been initialised yet — treat as trial
        const elapsed = Date.now() - new Date(trialStart).getTime();
        const days = elapsed / (1000 * 60 * 60 * 24);
        if (days < TRIAL_DAYS) return 'trial';
        return 'trial_expired';
    })();

    const trialDaysLeft = (() => {
        if (!trialStart || status === 'premium') return TRIAL_DAYS;
        const elapsed = Date.now() - new Date(trialStart).getTime();
        const days = elapsed / (1000 * 60 * 60 * 24);
        return Math.max(0, Math.ceil(TRIAL_DAYS - days));
    })();

    const hasFullAccess = status === 'premium' || status === 'trial';

    const canAccessExercise = useCallback(
        (type: ExerciseType): boolean => {
            if (hasFullAccess) return true;
            // Free users: can access only the one exercise type they chose
            if (!freeExerciseType) return true; // hasn't chosen yet — allow entry
            return freeExerciseType === type;
        },
        [hasFullAccess, freeExerciseType],
    );

    const setFreeExercise = useCallback(async (type: ExerciseType) => {
        setFreeExerciseType(type);
        await AsyncStorage.setItem(FREE_EXERCISE_KEY, type);
    }, []);

    const resetFreeExercise = useCallback(async () => {
        setFreeExerciseType(null);
        await AsyncStorage.removeItem(FREE_EXERCISE_KEY);
    }, []);

    const canSavePhrase = useCallback(
        (currentCount: number): boolean => {
            if (hasFullAccess) return true;
            return currentCount < FREE_PHRASE_LIMIT;
        },
        [hasFullAccess],
    );

    const initTrial = useCallback(async () => {
        const existing = await AsyncStorage.getItem(TRIAL_START_KEY);
        if (!existing) {
            const now = new Date().toISOString();
            await AsyncStorage.setItem(TRIAL_START_KEY, now);
            setTrialStart(now);
        }
    }, []);

    return {
        status,
        isPremium,
        isTrialActive: status === 'trial',
        trialDaysLeft,
        trialStartDate: trialStart,
        hasFullAccess,
        freeExerciseType,
        canAccessExercise,
        setFreeExercise,
        resetFreeExercise,
        canSavePhrase,
        initTrial,
    };
}
