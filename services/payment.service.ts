import { SUPABASE_ANON_KEY, SUPABASE_URL } from "../constants/config";

export type MobileMoneyProvider = 'mtn' | 'airtel';
export type PlanType = 'individual' | 'organisation';
export type PaymentStatus = 'idle' | 'initiating' | 'pending' | 'success' | 'failed' | 'error';

const PAYMENT_FUNCTION_URL = `${SUPABASE_URL}/functions/v1/pesapal-payment`;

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
  provider: MobileMoneyProvider;
  planType: PlanType;
  unlockedAt: string;
  transactionId?: string;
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
  userId: string = "anonymous",
  plan: string = "individual",
): Promise<{ transactionId: string }> {
  const validationError = validatePhone(phone, provider);
  if (validationError) throw new Error(validationError);

  const res = await fetch(PAYMENT_FUNCTION_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${SUPABASE_ANON_KEY}`,
    },
    body: JSON.stringify({ action: "initiate", amount, phone, userId, plan }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? `Payment initiation failed (${res.status})`);
  }

  const data = await res.json();
  return { transactionId: data.transactionId };
}

export async function pollPaymentStatus(
  transactionId: string,
  maxAttempts = 10,
  intervalMs = 5000,
): Promise<'success' | 'failed'> {
  for (let i = 0; i < maxAttempts; i++) {
    await new Promise((r) => setTimeout(r, intervalMs));
    try {
      const res = await fetch(PAYMENT_FUNCTION_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${SUPABASE_ANON_KEY}`,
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
