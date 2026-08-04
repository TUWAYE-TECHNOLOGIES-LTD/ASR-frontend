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

export async function redeemOrgCode(orgCode: string): Promise<{ success: boolean; message: string; orgName?: string }> {
  const supabase = getSupabase();
  if (!supabase) throw new Error("Supabase client not initialized.");

  const cleanCode = orgCode.trim().toUpperCase();

  const { data: userSession } = await supabase.auth.getSession();
  const userId = userSession?.session?.user?.id;

  if (!userId) {
    return { success: false, message: "User session not found. Please log in first." };
  }

  // 1. Try atomic SQL function join_organization_by_code
  try {
    const { data: rpcRes, error: rpcErr } = await supabase.rpc("join_organization_by_code", {
      p_user_id: userId,
      p_code: cleanCode,
    });

    if (!rpcErr && rpcRes) {
      return {
        success: Boolean(rpcRes.success),
        message: rpcRes.message || "Processed organization code.",
        orgName: rpcRes.org_name,
      };
    }
  } catch (e) {
    console.warn("RPC join_organization_by_code failed, using fallback:", e);
  }

  // 2. Fallback if RPC function is missing
  const { data: org, error: orgError } = await supabase
    .from("organizations")
    .select("id, name, status, max_patient_seats, used_patient_seats")
    .eq("org_code", cleanCode)
    .single();

  if (orgError || !org) {
    return { success: false, message: "Invalid Organization Activation Code. Please check the code and try again." };
  }

  if (org.status !== "active") {
    return { success: false, message: `Organization "${org.name}" subscription is currently ${org.status}. Please contact your administrator.` };
  }

  if (org.max_patient_seats > 0 && org.used_patient_seats >= org.max_patient_seats) {
    return { success: false, message: `Organization "${org.name}" has reached its maximum patient seat capacity.` };
  }

  // Assign user to organization
  const { error: profileError } = await supabase
    .from("profiles")
    .update({ organization_id: org.id })
    .eq("id", userId);

  if (profileError) {
    return { success: false, message: profileError.message || "Failed to join organization." };
  }

  // Insert organization member record if not exists
  await supabase
    .from("organization_members")
    .upsert(
      { organization_id: org.id, user_id: userId, role: "patient" },
      { onConflict: "organization_id,user_id" }
    );

  // Increment used_patient_seats count
  await supabase
    .from("organizations")
    .update({ used_patient_seats: (org.used_patient_seats || 0) + 1 })
    .eq("id", org.id);

  return {
    success: true,
    message: `Successfully joined ${org.name}! Your account has been upgraded with full organization features.`,
    orgName: org.name,
  };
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
