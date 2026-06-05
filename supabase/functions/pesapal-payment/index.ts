/**
 * Supabase Edge Function — Pesapal Payment Integration
 * Handles: auth token, order submission, status check
 * 
 * Deploy: supabase functions deploy pesapal-payment
 */

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const PESAPAL_CONSUMER_KEY = Deno.env.get("PESAPAL_CONSUMER_KEY") ?? "";
const PESAPAL_CONSUMER_SECRET = Deno.env.get("PESAPAL_CONSUMER_SECRET") ?? "";
const PESAPAL_BASE_URL = "https://cybqa.pesapal.com/pesapalv3"; // sandbox
// For production: https://pay.pesapal.com/v3

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

async function getAuthToken(): Promise<string> {
  const res = await fetch(`${PESAPAL_BASE_URL}/api/Auth/RequestToken`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Accept": "application/json" },
    body: JSON.stringify({
      consumer_key: PESAPAL_CONSUMER_KEY,
      consumer_secret: PESAPAL_CONSUMER_SECRET,
    }),
  });
  const data = await res.json();
  if (!data.token) throw new Error(`Auth failed: ${JSON.stringify(data)}`);
  return data.token;
}

async function registerIPN(token: string): Promise<string> {
  const res = await fetch(`${PESAPAL_BASE_URL}/api/URLSetup/RegisterIPN`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify({
      url: "https://prexabuidivzdrumcjho.supabase.co/functions/v1/pesapal-webhook",
      ipn_notification_type: "GET",
    }),
  });
  const data = await res.json();
  return data.ipn_id ?? "";
}

async function submitOrder(
  token: string,
  ipnId: string,
  amount: number,
  phone: string,
  userId: string,
  plan: string,
): Promise<{ order_tracking_id: string; redirect_url: string }> {
  const res = await fetch(`${PESAPAL_BASE_URL}/api/Transactions/SubmitOrderRequest`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify({
      id: `TUWAYE-${userId}-${Date.now()}`,
      currency: "UGX",
      amount,
      description: `Tuwaye AI ${plan} subscription`,
      callback_url: "https://prexabuidivzdrumcjho.supabase.co/functions/v1/pesapal-webhook",
      notification_id: ipnId,
      billing_address: {
        phone_number: phone,
        country_code: "UG",
      },
    }),
  });
  const data = await res.json();
  if (!data.order_tracking_id) throw new Error(`Order failed: ${JSON.stringify(data)}`);
  return data;
}

async function checkStatus(token: string, orderTrackingId: string): Promise<string> {
  const res = await fetch(
    `${PESAPAL_BASE_URL}/api/Transactions/GetTransactionStatus?orderTrackingId=${orderTrackingId}`,
    {
      headers: {
        "Accept": "application/json",
        "Authorization": `Bearer ${token}`,
      },
    },
  );
  const data = await res.json();
  // payment_status_description: "Completed", "Failed", "Pending", "Invalid"
  return data.payment_status_description ?? "Pending";
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { action, amount, phone, userId, plan, orderTrackingId } = await req.json();

    if (action === "initiate") {
      const token = await getAuthToken();
      const ipnId = await registerIPN(token);
      const order = await submitOrder(token, ipnId, amount, phone, userId, plan);
      return new Response(
        JSON.stringify({ transactionId: order.order_tracking_id, redirectUrl: order.redirect_url }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    if (action === "check") {
      const token = await getAuthToken();
      const status = await checkStatus(token, orderTrackingId);
      const success = status === "Completed";
      return new Response(
        JSON.stringify({ status: success ? "success" : status.toLowerCase() }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
