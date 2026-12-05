import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const PAYMENT_WEBHOOK_SECRET = Deno.env.get("PAYMENT_WEBHOOK_SECRET") ?? "";

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

function json(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function getPaymentWebhookSecret(): Promise<string> {
  try {
    const { data } = await supabase
      .from("app_secrets")
      .select("value")
      .eq("name", "flutterwave_webhook_secret")
      .maybeSingle();

    return String(data?.value || PAYMENT_WEBHOOK_SECRET);
  } catch {
    return PAYMENT_WEBHOOK_SECRET;
  }
}

function periodEndFor(interval: string | null): Date {
  const end = new Date();
  if (interval === "year") {
    end.setFullYear(end.getFullYear() + 1);
  } else {
    end.setMonth(end.getMonth() + 1);
  }
  return end;
}

async function activateSubscription(params: {
  userId: string;
  planId: string;
  providerPaymentId: string;
  providerReference: string;
  amountCents: number;
  currency: string;
  interval: string | null;
  payload: unknown;
}) {
  const now = new Date();
  const currentPeriodEnd = periodEndFor(params.interval);

  const { data: existingPayment } = await supabase
    .from("payments")
    .select("id")
    .eq("provider_payment_id", params.providerPaymentId)
    .maybeSingle();

  if (existingPayment) {
    await supabase
      .from("payments")
      .update({
        status: "success",
        plan_id: params.planId,
        amount_cents: params.amountCents,
        currency: params.currency,
        provider_reference: params.providerReference,
        metadata: params.payload,
      })
      .eq("id", existingPayment.id);
  } else {
    await supabase.from("payments").insert({
      user_id: params.userId,
      plan_id: params.planId,
      amount_cents: params.amountCents,
      currency: params.currency,
      status: "success",
      provider: "flutterwave",
      provider_payment_id: params.providerPaymentId,
      provider_reference: params.providerReference,
      metadata: params.payload,
    });
  }

  await supabase
    .from("subscriptions")
    .upsert(
      {
        user_id: params.userId,
        plan_id: params.planId,
        status: "active",
        provider: "flutterwave",
        provider_subscription_id: params.providerPaymentId,
        current_period_start: now.toISOString(),
        current_period_end: currentPeriodEnd.toISOString(),
        updated_at: now.toISOString(),
      },
      { onConflict: "user_id" },
    );
}

serve(async (req) => {
  const webhookSecret = await getPaymentWebhookSecret();
  const verifHash = req.headers.get("verif-hash");
  if (!webhookSecret || verifHash !== webhookSecret) {
    return json({ error: "Unauthorized" }, 401);
  }

  const payload = await req.json().catch(() => null);
  if (!payload) return json({ error: "Invalid JSON body" }, 400);

  const event = payload.event;
  const data = payload.data;
  if (event !== "charge.completed" || !data) return json({ ok: true, ignored: true });

  const userId = data.meta?.user_id;
  const planId = data.meta?.plan_id;
  const providerPaymentId = String(data.id ?? "");
  const providerReference = String(data.tx_ref ?? data.flw_ref ?? "");

  if (!userId || !planId || !providerPaymentId) {
    return json({ ok: true, ignored: true, reason: "missing metadata" });
  }

  const { data: plan } = await supabase
    .from("plans")
    .select("interval")
    .eq("id", planId)
    .maybeSingle();

  if (data.status === "successful") {
    await activateSubscription({
      userId,
      planId,
      providerPaymentId,
      providerReference,
      amountCents: Math.round(Number(data.amount ?? 0) * 100),
      currency: data.currency ?? "UGX",
      interval: plan?.interval ?? null,
      payload,
    });
  } else {
    const { data: existingPayment } = await supabase
      .from("payments")
      .select("id")
      .eq("provider_payment_id", providerPaymentId)
      .maybeSingle();

    if (existingPayment) {
      await supabase
        .from("payments")
        .update({
          status: "failed",
          failure_reason: data.processor_response ?? data.status ?? "Payment failed",
          metadata: payload,
        })
        .eq("id", existingPayment.id);
    } else {
      await supabase.from("payments").insert({
        user_id: userId,
        plan_id: planId,
        amount_cents: Math.round(Number(data.amount ?? 0) * 100),
        currency: data.currency ?? "UGX",
        status: "failed",
        provider: "flutterwave",
        provider_payment_id: providerPaymentId,
        provider_reference: providerReference,
        failure_reason: data.processor_response ?? data.status ?? "Payment failed",
        metadata: payload,
      });
    }
  }

  return json({ ok: true });
});
