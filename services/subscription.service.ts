import { getSupabase } from '../lib/supabase';
import type { MobileMoneyProvider, PlanType, PremiumDetails } from './payment.service';

export interface Subscription {
    id: string;
    userId: string;
    planType: PlanType;
    provider: MobileMoneyProvider;
    transactionId: string | null;
    status: 'active' | 'revoked' | 'expired';
    unlockedAt: string;
    expiresAt: string | null;
}

/** Maps a Supabase row to our typed Subscription object */
function mapRow(row: Record<string, unknown>): Subscription {
    return {
        id: row.id as string,
        userId: row.user_id as string,
        planType: row.plan_type as PlanType,
        provider: row.provider as MobileMoneyProvider,
        transactionId: (row.transaction_id as string | null) ?? null,
        status: row.status as Subscription['status'],
        unlockedAt: row.unlocked_at as string,
        expiresAt: (row.expires_at as string | null) ?? null,
    };
}

/**
 * Fetches the active subscription for the current authenticated user.
 * Returns null if no active subscription exists or Supabase is unavailable.
 */
export async function fetchActiveSubscription(): Promise<Subscription | null> {
    const supabase = getSupabase();
    if (!supabase) return null;

    const { data, error } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('status', 'active')
        .maybeSingle();

    if (error) {
        console.warn('[subscription] fetch error:', error.message);
        return null;
    }

    if (!data) return null;

    // Check expiry (for future time-limited plans)
    if (data.expires_at && new Date(data.expires_at) < new Date()) {
        await expireSubscription(data.id);
        return null;
    }

    return mapRow(data);
}

/**
 * Saves a new subscription to Supabase after a successful payment.
 * Upserts so a repeated payment upgrades / refreshes the existing record.
 */
export async function saveSubscription(
    details: PremiumDetails,
    userId: string,
): Promise<Subscription | null> {
    const supabase = getSupabase();
    if (!supabase) return null;

    // Revoke any existing active subscription first (clean slate)
    await supabase
        .from('subscriptions')
        .update({ status: 'revoked', updated_at: new Date().toISOString() })
        .eq('user_id', userId)
        .eq('status', 'active');

    const expiresAt = details.expiresAt ?? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

    const { data, error } = await supabase
        .from('subscriptions')
        .insert({
            user_id: userId,
            plan_type: details.planType,
            provider: details.provider,
            transaction_id: details.transactionId ?? null,
            status: 'active',
            unlocked_at: details.unlockedAt,
            expires_at: expiresAt,
        })
        .select()
        .single();

    if (error) {
        console.warn('[subscription] save error:', error.message);
        return null;
    }

    return mapRow(data);
}

/**
 * Marks a subscription as expired.
 */
export async function expireSubscription(subscriptionId: string): Promise<void> {
    const supabase = getSupabase();
    if (!supabase) return;

    const { error } = await supabase
        .from('subscriptions')
        .update({ status: 'expired', updated_at: new Date().toISOString() })
        .eq('id', subscriptionId);

    if (error) {
        console.warn('[subscription] expire error:', error.message);
    }
}

/**
 * Revokes a subscription by ID (marks it as revoked, not deleted).
 */
export async function revokeSubscription(subscriptionId: string): Promise<void> {
    const supabase = getSupabase();
    if (!supabase) return;

    const { error } = await supabase
        .from('subscriptions')
        .update({ status: 'revoked', updated_at: new Date().toISOString() })
        .eq('id', subscriptionId);

    if (error) {
        console.warn('[subscription] revoke error:', error.message);
    }
}

/**
 * Converts a Subscription row into PremiumDetails (for the payment store).
 */
export function subscriptionToPremiumDetails(sub: Subscription): PremiumDetails {
    return {
        provider: sub.provider,
        planType: sub.planType,
        unlockedAt: sub.unlockedAt,
        expiresAt: sub.expiresAt ?? undefined,
        transactionId: sub.transactionId ?? undefined,
    };
}
