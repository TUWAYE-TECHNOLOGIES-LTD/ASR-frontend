import { SUPABASE_ANON_KEY, SUPABASE_URL } from "../constants/config";
import { getSupabase } from "../lib/supabase";

export type MobileMoneyProvider = 'mtn' | 'airtel';
export type PaymentProvider = MobileMoneyProvider | 'flutterwave' | 'manual';
export type PlanType = 'individual' | 'organisation';
export type PaymentStatus = 'idle' | 'initiating' | 'pending' | 'success' | 'failed' | 'error';

const PAYMENT_FUNCTION_URL = `${SUPABASE_URL}/functions/v1/flutterwave-payment`;

export interface DbPlan {
  id: string;
  slug: string;
  name: string;
  description: string;
  plan_type: 'individual' | 'organization';
  price_cents: number;
  currency: string;
  interval: string;
  trial_days: number;
  features: string[];
}

export const PLAN_PRICES: Record<PlanType, number> = {
  individual: 10000,
  organisation: 500000,
};

export const PLAN_LABELS: Record<PlanType, string> = {
  individual: 'Individual',
  organisation: 'Organisation',
};

export const PLAN_DESCRIPTIONS: Record<PlanType, string> = {
  individual: 'For a single user — unlimited practice sessions & detailed feedback.',
  organisation: 'For clinics & schools — manage multiple patients under one account.',
};

export interface PremiumDetails {
  provider: PaymentProvider;
  planType: PlanType;
  unlockedAt: string;
  transactionId?: string;
}

export async function fetchActivePlans(): Promise<DbPlan[]> {
  const supabase = getSupabase();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("plans")
    .select("*")
    .eq("is_active", true)
    .order("price_cents", { ascending: true });

  if (error) {
    console.error("Error fetching active plans:", error);
    return [];
  }
  return data || [];
}

/** Use the same atomic server join and entitlement refresh as Settings. */
export async function redeemOrgCode(orgCode: string): Promise<{ success: boolean; message: string; orgName?: string }> {
  const { joinOrganizationByCode } = await import('./organization.service');
  return joinOrganizationByCode(orgCode);
}
async function getAuthorizationHeader(): Promise<string> {
  const supabase = getSupabase();
  const { data } = supabase ? await supabase.auth.getSession() : { data: { session: null } };
  return `Bearer ${data.session?.access_token ?? SUPABASE_ANON_KEY}`;
}

export function validatePhone(phone: string, provider: MobileMoneyProvider): string | null {
  const digits = phone.replace(/\D/g, '');
  const local = digits.startsWith('256') ? '0' + digits.slice(3) : digits;
  if (local.length !== 10 || !local.startsWith('0')) {
    return 'Enter a valid 10-digit Ugandan phone number.';
  }
  const prefix = local.slice(0, 3);
  const mtnPrefixes = ['077', '078', '076', '039'];
  const airtelPrefixes = ['075', '070', '074'];
  if (provider === 'mtn' && !mtnPrefixes.includes(prefix)) {
    return 'That number does not look like an MTN number (077, 078).';
  }
  if (provider === 'airtel' && !airtelPrefixes.includes(prefix)) {
    return 'That number does not look like an Airtel number (075, 070).';
  }
  return null;
}

export async function initiatePayment(
  provider: MobileMoneyProvider,
  phone: string,
  amount: number,
  userId: string,
  plan: PlanType,
): Promise<{ transactionId: string; redirectUrl?: string }> {
  const validationError = validatePhone(phone, provider);
  if (validationError) throw new Error(validationError);

  const authorization = await getAuthorizationHeader();

  const res = await fetch(PAYMENT_FUNCTION_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": authorization,
    },
    body: JSON.stringify({ action: "initiate", provider, amount, phone, userId, plan }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? `Payment initiation failed (${res.status})`);
  }

  const data = await res.json();
  return { transactionId: data.transactionId, redirectUrl: data.redirectUrl };
}

export async function pollPaymentStatus(
  transactionId: string,
  maxAttempts = 10,
  intervalMs = 5000,
): Promise<'success' | 'failed'> {
  for (let i = 0; i < maxAttempts; i++) {
    await new Promise((r) => setTimeout(r, intervalMs));
    try {
      const authorization = await getAuthorizationHeader();
      const res = await fetch(PAYMENT_FUNCTION_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": authorization,
        },
        body: JSON.stringify({ action: "check", orderTrackingId: transactionId }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.status === "success") return "success";
        if (data.status === "failed" || data.status === "invalid") return "failed";
        // pending — continue polling
      }
    } catch {
      // network error during poll — continue
    }
  }
  return 'failed';
}

