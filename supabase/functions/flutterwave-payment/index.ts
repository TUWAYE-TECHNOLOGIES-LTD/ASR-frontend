import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const FLUTTERWAVE_BASE_URL = "https://api.flutterwave.com/v3";
const FLUTTERWAVE_SECRET_KEY = Deno.env.get("FLUTTERWAVE_SECRET_KEY") ?? "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const APP_PAYMENT_REDIRECT_URL =
  Deno.env.get("APP_PAYMENT_REDIRECT_URL") ?? "tuwaye://payment/callback";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

type PlanType = "individual" | "organisation";
type FlutterwaveConfig = {
  enabled: boolean;
  secretKey: string;
  redirectUrl: string;
};

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

function json(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function normaliseUgandanPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("256")) return digits;
  if (digits.startsWith("0")) return `256${digits.slice(1)}`;
  return digits;
}

async function getFlutterwaveConfig(): Promise<FlutterwaveConfig> {
  const fallback = {
    enabled: true,
    secretKey: FLUTTERWAVE_SECRET_KEY,
    redirectUrl: APP_PAYMENT_REDIRECT_URL,
  };

  try {
    const [{ data: settings }, { data: secret }] = await Promise.all([
      supabase
        .from("app_settings")
        .select("value")
        .eq("key", "payments_flutterwave")
        .maybeSingle(),
      supabase
        .from("app_secrets")
        .select("value")
        .eq("name", "flutterwave_secret_key")
        .maybeSingle(),
    ]);

    const value = (settings?.value ?? {}) as Record<string, unknown>;

    return {
      enabled: value.enabled !== false,
      secretKey: String(secret?.value || fallback.secretKey),
      redirectUrl: String(value.redirectUrl || fallback.redirectUrl),
    };
  } catch {
    return fallback;
  }
}

async function getUser(req: Request) {
  const token = req.headers.get("Authorization")?.replace("Bearer ", "");
  if (!token) return null;

  const { data, error } = await supabase.auth.getUser(token);
  if (error) return null;
  return data.user;
}

async function getPlan(plan: PlanType) {
  const slugs = plan === "organisation"
    ? ["organisation", "organization"]
    : ["individual"];

  const { data, error } = await supabase
    .from("plans")
    .select("id, slug, name, price_cents, currency, interval")
    .in("slug", slugs)
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data;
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
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const flutterwaveConfig = await getFlutterwaveConfig();
    if (!flutterwaveConfig.enabled) return json({ error: "Flutterwave payments are disabled" }, 503);
    if (!flutterwaveConfig.secretKey) return json({ error: "Missing Flutterwave secret key" }, 500);

    const user = await getUser(req);
    if (!user) return json({ error: "Unauthorized" }, 401);

    const body = await req.json();

    if (body.action === "initiate") {
      if (body.userId !== user.id) return json({ error: "User mismatch" }, 403);

      const planType = body.plan as PlanType;
      const plan = await getPlan(planType);
      if (!plan) return json({ error: `Active plan not found for ${planType}` }, 400);

      const amount = Number(plan.price_cents) / 100;
      const txRef = `TUWAYE-${user.id}-${Date.now()}`;
      const phoneNumber = normaliseUgandanPhone(String(body.phone ?? ""));

      const chargeResponse = await fetch(
        `${FLUTTERWAVE_BASE_URL}/charges?type=mobile_money_uganda`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${flutterwaveConfig.secretKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            tx_ref: txRef,
            amount,
            currency: plan.currency,
            email: user.email,
            phone_number: phoneNumber,
            fullname: user.user_metadata?.full_name ?? user.email ?? "Tuwaye User",
            redirect_url: flutterwaveConfig.redirectUrl,
            meta: {
              user_id: user.id,
              plan_id: plan.id,
              plan_slug: plan.slug,
            },
          }),
        },
      );

      const charge = await chargeResponse.json();
      if (!chargeResponse.ok || charge.status === "error") {
        return json({ error: charge.message ?? "Flutterwave charge failed" }, 400);
      }

      const transactionId = String(charge.data?.id ?? txRef);
      const redirectUrl =
        charge.meta?.authorization?.redirect ??
        charge.data?.link ??
        charge.data?.redirect_url;

      await supabase.from("payments").insert({
        user_id: user.id,
        plan_id: plan.id,
        amount_cents: plan.price_cents,
        currency: plan.currency,
        status: "pending",
        provider: "flutterwave",
        provider_payment_id: transactionId === txRef ? null : transactionId,
        provider_reference: txRef,
        metadata: charge,
      });

      return json({ transactionId, redirectUrl });
    }

    if (body.action === "check") {
      const transactionId = String(body.orderTrackingId ?? "");
      if (!/^\d+$/.test(transactionId)) return json({ status: "pending" });

      const verifyResponse = await fetch(
        `${FLUTTERWAVE_BASE_URL}/transactions/${transactionId}/verify`,
        { headers: { Authorization: `Bearer ${flutterwaveConfig.secretKey}` } },
      );
      const verification = await verifyResponse.json();
      if (!verifyResponse.ok) return json({ status: "pending" });

      const data = verification.data;
      const txRef = String(data?.tx_ref ?? "");

      const { data: pendingPayment } = await supabase
        .from("payments")
        .select("id, user_id, plan_id, amount_cents, currency, plans(interval)")
        .eq("provider_reference", txRef)
        .maybeSingle();

      if (!pendingPayment || pendingPayment.user_id !== user.id) {
        return json({ status: "pending" });
      }

      if (data?.status === "successful") {
        await activateSubscription({
          userId: user.id,
          planId: pendingPayment.plan_id,
          providerPaymentId: transactionId,
          providerReference: txRef,
          amountCents: pendingPayment.amount_cents,
          currency: pendingPayment.currency,
          interval: pendingPayment.plans?.interval ?? null,
        });

        return json({ status: "success" });
      }

      if (["failed", "cancelled"].includes(String(data?.status))) {
        await supabase
          .from("payments")
          .update({
            status: "failed",
            provider_payment_id: transactionId,
            failure_reason: data?.processor_response ?? data?.status,
            metadata: verification,
          })
          .eq("id", pendingPayment.id);

        return json({ status: "failed" });
      }

      return json({ status: "pending" });
    }

    return json({ error: "Unknown action" }, 400);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected payment error";
    return json({ error: message }, 500);
  }
});
