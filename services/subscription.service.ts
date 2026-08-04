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
 * Fetches the active subscription/access grant or organization membership status for the current user.
 */
export async function fetchActiveSubscription(): Promise<Subscription | null> {
    const supabase = getSupabase();
    if (!supabase) return null;

    const { data: userSession } = await supabase.auth.getSession();
    const userId = userSession?.session?.user?.id;

    // 1. Direct user subscription check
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

    if (!error && data) {
        const sub = mapRow(data);
        if (!sub.expiresAt || new Date(sub.expiresAt) > new Date()) {
            return sub;
        }
    }

    // 2. Organization membership check
    if (userId) {
        const { data: profile } = await supabase
            .from('profiles')
            .select('organization_id')
            .eq('id', userId)
            .single();

        if (profile?.organization_id) {
            // Check organization subscription
            const { data: orgSub } = await supabase
                .from('subscriptions')
                .select(`
                    id,
                    organization_id,
                    status,
                    provider,
                    current_period_start,
                    current_period_end,
                    created_at,
                    plans ( slug, name )
                `)
                .eq('organization_id', profile.organization_id)
                .in('status', ['trialing', 'active'])
                .order('updated_at', { ascending: false })
                .limit(1)
                .maybeSingle();

            if (orgSub) {
                return {
                    id: orgSub.id,
                    userId,
                    planType: 'organisation',
                    provider: (orgSub.provider as PaymentProvider) || 'manual',
                    transactionId: null,
                    status: orgSub.status as Subscription['status'],
                    unlockedAt: (orgSub.current_period_start as string | null) ?? new Date().toISOString(),
                    expiresAt: orgSub.current_period_end as string | null,
                };
            }

            // Fallback: check if organization itself has status = 'active'
            const { data: org } = await supabase
                .from('organizations')
                .select('id, name, status, expires_at')
                .eq('id', profile.organization_id)
                .single();

            if (org && org.status === 'active') {
                if (!org.expires_at || new Date(org.expires_at) > new Date()) {
                    return {
                        id: org.id,
                        userId,
                        planType: 'organisation',
                        provider: 'manual',
                        transactionId: null,
                        status: 'active',
                        unlockedAt: new Date().toISOString(),
                        expiresAt: org.expires_at || null,
                    };
                }
            }
        }
    }

    // 3. Direct access grant check
    const { data: grant, error: grantError } = await supabase
        .from('access_grants')
        .select('id, user_id, expires_at, created_at')
        .gt('expires_at', new Date().toISOString())
        .order('expires_at', { ascending: false })
        .limit(1)
        .maybeSingle();

    if (grantError || !grant) return null;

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

export interface DetailedSubscriptionInfo {
    isPremium: boolean;
    reason: 'premium_active' | 'org_expired' | 'individual_expired' | 'freemium';
    orgName?: string;
    expiresAt?: string;
}

/**
 * Fetches granular subscription & organization context to determine exact freemium reason.
 */
export async function fetchDetailedSubscriptionInfo(): Promise<DetailedSubscriptionInfo> {
    const activeSub = await fetchActiveSubscription();
    if (activeSub) {
        return { isPremium: true, reason: 'premium_active', expiresAt: activeSub.expiresAt || undefined };
    }

    const supabase = getSupabase();
    if (!supabase) return { isPremium: false, reason: 'freemium' };

    const { data: userSession } = await supabase.auth.getSession();
    const userId = userSession?.session?.user?.id;
    if (!userId) return { isPremium: false, reason: 'freemium' };

    try {
        // 1. Check if user is linked to an organization that is expired/inactive
        const { data: profile } = await supabase
            .from('profiles')
            .select('organization_id')
            .eq('id', userId)
            .maybeSingle();

        if (profile?.organization_id) {
            const { data: org } = await supabase
                .from('organizations')
                .select('name, status, expires_at')
                .eq('id', profile.organization_id)
                .maybeSingle();

            if (org) {
                if (org.status === 'expired' || (org.expires_at && new Date(org.expires_at) < new Date())) {
                    return { isPremium: false, reason: 'org_expired', orgName: org.name };
                }
            }
        }

        // 2. Check if user had an expired individual subscription
        const { data: pastSub } = await supabase
            .from('subscriptions')
            .select('status, expires_at')
            .eq('user_id', userId)
            .in('status', ['expired', 'canceled', 'cancelled'])
            .order('updated_at', { ascending: false })
            .limit(1)
            .maybeSingle();

        if (pastSub) {
            return { isPremium: false, reason: 'individual_expired' };
        }
    } catch (e) {
        console.warn('[subscription] Error fetching detailed status:', e);
    }

    return { isPremium: false, reason: 'freemium' };
}

