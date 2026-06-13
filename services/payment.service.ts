export type MobileMoneyProvider = 'mtn' | 'airtel';
export type PlanType = 'individual' | 'organisation';
export type PaymentStatus = 'idle' | 'initiating' | 'pending' | 'success' | 'failed' | 'error';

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
  unlockedAt: string; // ISO date string
  expiresAt?: string; // ISO date string for next renewal
  transactionId?: string;
}

/**
 * Validates a Ugandan mobile number (MTN: 077/078, Airtel: 075/070).
 * Accepts formats: 07XXXXXXXX or +2567XXXXXXXX
 */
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

/**
 * Initiates a mobile money payment request.
 * Replace with your actual payment gateway (e.g. Flutterwave, MTN MoMo API).
 */
export async function initiatePayment(
  provider: MobileMoneyProvider,
  phone: string,
  amount: number,
): Promise<{ transactionId: string }> {
  const validationError = validatePhone(phone, provider);
  if (validationError) throw new Error(validationError);

  // Simulate network delay — replace with real API call
  await new Promise((r) => setTimeout(r, 1500));
  const transactionId = `TXN-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  return { transactionId };
}

/**
 * Polls for payment confirmation.
 * In production, replace with a real status-check API call using transactionId.
 */
export async function pollPaymentStatus(
  transactionId: string,
  maxAttempts = 6,
  intervalMs = 3000,
): Promise<'success' | 'failed'> {
  for (let i = 0; i < maxAttempts; i++) {
    await new Promise((r) => setTimeout(r, intervalMs));
    // TODO: replace with real API: const res = await api.checkPayment(transactionId)
    // Simulates success on second poll to mimic a real USSD approval delay
    if (i >= 1) return 'success';
  }
  return 'failed';
}
