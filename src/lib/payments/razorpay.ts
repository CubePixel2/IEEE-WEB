import type { SupabaseClient } from "@supabase/supabase-js";

export interface PaymentPublicConfig {
  razorpayEnabled: boolean;
  razorpayKeyId: string | null;
  upiEnabled: boolean;
  upiId: string | null;
  upiPayeeName: string;
}

/**
 * Returns only public/publishable payment config safe to send to the browser.
 * Never exposes RAZORPAY_KEY_SECRET or SUPABASE_SERVICE_ROLE_KEY.
 */
export function getPaymentPublicConfig(): PaymentPublicConfig {
  const razorpayKeyId = (
    process.env.RAZORPAY_KEY_ID ||
    process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ||
    ""
  ).trim();
  const razorpaySecret = (process.env.RAZORPAY_KEY_SECRET || "").trim();
  const upiId = (
    process.env.NEXT_PUBLIC_UPI_ID ||
    process.env.UPI_ID ||
    ""
  ).trim();
  const upiPayeeName =
    (
      process.env.NEXT_PUBLIC_UPI_PAYEE_NAME ||
      process.env.UPI_PAYEE_NAME ||
      "IEEE Kerala Hub"
    ).trim() || "IEEE Kerala Hub";

  return {
    razorpayEnabled: Boolean(razorpayKeyId && razorpaySecret),
    razorpayKeyId: razorpayKeyId && razorpaySecret ? razorpayKeyId : null,
    upiEnabled: Boolean(upiId),
    upiId: upiId || null,
    upiPayeeName,
  };
}

export interface RazorpayOrderResult {
  id: string;
  amount: number;
  currency: string;
  status: string;
}

/**
 * Creates a Razorpay order via REST API (Cloudflare Workers compatible — no Node SDK).
 */
export async function createRazorpayOrder(input: {
  amountInr: number;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<RazorpayOrderResult> {
  const keyId = (
    process.env.RAZORPAY_KEY_ID ||
    process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ||
    ""
  ).trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || "").trim();

  if (!keyId || !keySecret) {
    throw new Error("Online card/UPI gateway is not configured yet.");
  }

  const credentials = btoa(`${keyId}:${keySecret}`);
  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: Math.round(input.amountInr * 100), // paise
      currency: "INR",
      receipt: input.receipt.slice(0, 40),
      notes: input.notes ?? {},
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    console.error("Razorpay order creation failed:", response.status, errText);
    throw new Error("Unable to initiate online checkout right now. Please try again.");
  }

  const order = (await response.json()) as Partial<RazorpayOrderResult>;
  if (!order.id || typeof order.amount !== "number") {
    throw new Error("Invalid response received from payment provider.");
  }

  return {
    id: order.id,
    amount: order.amount,
    currency: order.currency || "INR",
    status: order.status || "created",
  };
}

/**
 * Constant-time HMAC-SHA256 verification using Web Crypto API (works on Workers & Node).
 */
export async function verifyRazorpaySignature(input: {
  orderId: string;
  paymentId: string;
  signature: string;
}): Promise<boolean> {
  const secret = (process.env.RAZORPAY_KEY_SECRET || "").trim();
  if (!secret) return false;

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const payload = `${input.orderId}|${input.paymentId}`;
  const macBuffer = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  const macBytes = new Uint8Array(macBuffer);

  let expectedHex = "";
  for (let i = 0; i < macBytes.length; i++) {
    expectedHex += macBytes[i].toString(16).padStart(2, "0");
  }

  const provided = input.signature.trim().toLowerCase();
  if (expectedHex.length !== provided.length) return false;

  let diff = 0;
  for (let i = 0; i < expectedHex.length; i++) {
    diff |= expectedHex.charCodeAt(i) ^ provided.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Extends (or starts) a user's active subscription by `durationDays`.
 */
export async function grantSubscriptionDays(
  adminClient: SupabaseClient,
  userId: string,
  durationDays: number
): Promise<{ subscriptionStatus: string; subscriptionExpiresAt: string }> {
  const { data: userRow } = await adminClient
    .from("users")
    .select("subscription_status, subscription_expires_at")
    .eq("id", userId)
    .maybeSingle();

  const existingExpiry = userRow?.subscription_expires_at
    ? new Date(userRow.subscription_expires_at).getTime()
    : 0;
  const baseTime =
    userRow?.subscription_status === "active" && existingExpiry > Date.now()
      ? existingExpiry
      : Date.now();

  const expiresAt = new Date(
    baseTime + durationDays * 24 * 60 * 60 * 1000
  ).toISOString();

  const { error } = await adminClient
    .from("users")
    .update({
      subscription_status: "active",
      subscription_expires_at: expiresAt,
    })
    .eq("id", userId);

  if (error) {
    throw new Error("Payment verified, but failed to update subscription status.");
  }

  return {
    subscriptionStatus: "active",
    subscriptionExpiresAt: expiresAt,
  };
}
