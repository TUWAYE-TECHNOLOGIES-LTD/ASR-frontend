import { getSupabase } from '../lib/supabase';
import type { PaymentProvider, PlanType, PremiumDetails } from './payment.service';

export interface Subscription {
    id: string;
    userId: string;
    planType: PlanType;
    provider: PaymentProvider;
    transactionId: string | null;
    status: 'trialing' | 'active' | 'past_due' | 'canceled' | 'expired' | 'manual';
    unlockedAt: string;
    expiresAt: string | null;
}

type PlanRow = {
    slug?: string | null;
    name?: string | null;
};

/** Maps a Supabase row to our typed Subscription object */
function mapRow(row: Record<string, unknown>): Subscription {
    const plan = row.plans as PlanRow | null | undefined;
    const planSlug = plan?.slug ?? plan?.name ?? '';
    const planType: PlanType = planSlug.toLowerCase().includes('org')
        ? 'organisation'
        : 'individual';

    return {
        id: row.id as string,
        userId: row.user_id as string,
        planType,
        provider: ((row.provider as string | null) ?? 'flutterwave') as PaymentProvider,
        transactionId: (row.provider_payment_id as string | null) ??
            (row.provider_subscription_id as string | null) ??
            null,
        status: row.status as Subscription['status'],
        unlockedAt: (row.current_period_start as string | null) ??
            (row.created_at as string | null) ??
            new Date().toISOString(),
        expiresAt: (row.current_period_end as string | null) ??
            (row.trial_ends_at as string | null) ??
            null,
    };
}

/**
 * Fetches the active subscription/access grant for the current authenticated user.
 * The payment webhook/Edge Function owns writes; mobile only reads the result.
 */
export async function fetchActiveSubscription(): Promise<Subscription | null> {
    const supabase = getSupabase();
    if (!supabase) return null;

    const { data, error } = await supabase
        .from('subscriptions')
        .select(`
            id,
            user_id,
            status,
            provider,
            provider_subscription_id,
            current_period_start,
            current_period_end,
            trial_ends_at,
            created_at,
            plans ( slug, name )
        `)
        .in('status', ['trialing', 'active'])
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

    if (error) {
        console.warn('[subscription] fetch error:', error.message);
        return null;
    }

    if (data) {
        const sub = mapRow(data);
        if (sub.expiresAt && new Date(sub.expiresAt) < new Date()) {
            return null;
        }
        return sub;
    }

    const { data: grant, error: grantError } = await supabase
        .from('access_grants')
        .select('id, user_id, expires_at, created_at')
        .gt('expires_at', new Date().toISOString())
        .order('expires_at', { ascending: false })
        .limit(1)
        .maybeSingle();

    if (grantError) {
        console.warn('[subscription] access grant fetch error:', grantError.message);
        return null;
    }

    if (!grant) return null;

    return {
        id: grant.id,
        userId: grant.user_id,
        planType: 'individual',
        provider: 'manual',
        transactionId: null,
        status: 'manual',
        unlockedAt: grant.created_at ?? new Date().toISOString(),
        expiresAt: grant.expires_at,
    };
}

/**
 * Local revoke helper. Server-side cancellation is handled by payment webhooks/admin.
 */
export async function revokeSubscription(subscriptionId: string): Promise<void> {
    console.warn('[subscription] local revoke only; server subscription unchanged:', subscriptionId);
}

/**
 * Converts a Subscription row into PremiumDetails (for the payment store).
 */
export function subscriptionToPremiumDetails(sub: Subscription): PremiumDetails {
    return {
        provider: sub.provider,
        planType: sub.planType,
        unlockedAt: sub.unlockedAt,
        transactionId: sub.transactionId ?? undefined,
    };
}
