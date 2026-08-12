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
import { fetchDetailedSubscriptionInfo, DetailedSubscriptionInfo } from '../services/subscription.service';

const TRIAL_START_KEY = 'tuwaye_trial_start_v1';
const FREE_EXERCISE_KEY = 'tuwaye_free_exercise_v1'; // which exercise type the free user picked this session
const TRIAL_DAYS = 7;
export const FREE_PHRASE_LIMIT = 5;

export type FreemiumStatus =
    | 'premium'       // paid subscriber
    | 'trial'         // within 7-day free trial
    | 'trial_expired' // trial ended, no subscription
    | 'loading';      // still resolving

export type FreemiumReason =
    | 'premium_active'
    | 'trial_active'
    | 'freemium_active'
    | 'phrase_limit_reached'
    | 'individual_expired'
    | 'org_expired';

export type ExerciseType = 'sound' | 'word' | 'sentence' | 'breathing' | 'voice' | 'mouth';

export interface FreemiumState {
    status: FreemiumStatus;
    reason: FreemiumReason;
    orgName?: string;
    isPremium: boolean;
    isTrialActive: boolean;
    trialDaysLeft: number;
    trialStartDate: string | null;
    /** Whether the user has full access (premium OR active trial OR initial loading) */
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
    const [detailedInfo, setDetailedInfo] = useState<DetailedSubscriptionInfo>({
        isPremium: false,
        reason: 'freemium',
    });
    const [loaded, setLoaded] = useState(false);

    // Load persisted values and remote subscription details
    useEffect(() => {
        let mounted = true;
        (async () => {
            const [ts, fe, info] = await Promise.all([
                AsyncStorage.getItem(TRIAL_START_KEY),
                AsyncStorage.getItem(FREE_EXERCISE_KEY),
                fetchDetailedSubscriptionInfo(),
            ]);
            if (mounted) {
                setTrialStart(ts);
                setFreeExerciseType((fe as ExerciseType | null));
                setDetailedInfo(info);
                setLoaded(true);
            }
        })();
        return () => {
            mounted = false;
        };
    }, [isPremium]);

    const status: FreemiumStatus = (() => {
        // 1. If local payment store or remote sub info says premium, user IS premium immediately!
        // Never wait for network loading if we already know locally that the user is premium!
        if (isPremium || detailedInfo.isPremium) return 'premium';
        // 2. While hydration or remote detailed info is resolving, mark as loading
        if (!isHydrated || !loaded) return 'loading';
        // 3. Evaluate free trial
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

    // hasFullAccess should be true for premium, active trial, OR while still loading (prevents paywall flash)
    const hasFullAccess = status === 'premium' || status === 'trial' || status === 'loading';

    const reason: FreemiumReason = (() => {
        if (hasFullAccess) {
            return status === 'trial' ? 'trial_active' : 'premium_active';
        }
        if (detailedInfo.reason === 'org_expired') return 'org_expired';
        if (detailedInfo.reason === 'individual_expired') return 'individual_expired';
        return 'freemium_active';
    })();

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
        reason,
        orgName: detailedInfo.orgName,
        isPremium: status === 'premium',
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
