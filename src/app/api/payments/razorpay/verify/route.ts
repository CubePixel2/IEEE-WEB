import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUserSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPlanById } from "@/lib/subscription";
import {
  grantSubscriptionDays,
  verifyRazorpaySignature,
} from "@/lib/payments/razorpay";

const verifySchema = z.object({
  razorpay_order_id: z.string().trim().min(5).max(120),
  razorpay_payment_id: z.string().trim().min(5).max(120),
  razorpay_signature: z.string().trim().min(10).max(256),
});

export async function POST(request: Request) {
  try {
    const session = await getCurrentUserSession();
    if (!session) {
      return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payment verification payload." }, { status: 400 });
    }

    const adminClient = createAdminClient();
    if (!adminClient) {
      return NextResponse.json(
        { error: "Verification service is temporarily unavailable." },
        { status: 503 }
      );
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = parsed.data;

    // Look up the order and confirm it belongs to the authenticated user
    const { data: paymentRow, error: lookupError } = await adminClient
      .from("payments")
      .select("id, user_id, plan_id, status")
      .eq("razorpay_order_id", razorpay_order_id)
      .maybeSingle();

    if (lookupError || !paymentRow) {
      return NextResponse.json({ error: "Payment order not found." }, { status: 404 });
    }

    if (paymentRow.user_id !== session.userId) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    if (paymentRow.status === "paid") {
      return NextResponse.json({
        ok: true,
        alreadyProcessed: true,
        message: "Payment already verified! Your subscription is active.",
      });
    }

    const signatureValid = await verifyRazorpaySignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
    });

    if (!signatureValid) {
      await adminClient
        .from("payments")
        .update({
          status: "failed",
          razorpay_payment_id,
        })
        .eq("id", paymentRow.id);

      return NextResponse.json(
        { error: "Payment signature verification failed." },
        { status: 400 }
      );
    }

    const plan = getPlanById(paymentRow.plan_id);
    if (!plan) {
      return NextResponse.json({ error: "Associated plan not found." }, { status: 400 });
    }

    const { error: updatePayError } = await adminClient
      .from("payments")
      .update({
        status: "paid",
        razorpay_payment_id,
        razorpay_signature,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", paymentRow.id);

    if (updatePayError) {
      console.error("Failed to mark payment paid:", updatePayError.message);
      return NextResponse.json(
        { error: "Could not finalize payment record. Please contact support." },
        { status: 500 }
      );
    }

    const sub = await grantSubscriptionDays(adminClient, session.userId, plan.durationDays);

    return NextResponse.json({
      ok: true,
      planId: plan.id,
      planName: plan.name,
      subscriptionStatus: sub.subscriptionStatus,
      subscriptionExpiresAt: sub.subscriptionExpiresAt,
      message: `${plan.name} activated! Full content is now unlocked.`,
    });
  } catch (err) {
    console.error("POST /api/payments/razorpay/verify error:", err);
    return NextResponse.json(
      { error: "Unexpected error verifying payment." },
      { status: 500 }
    );
  }
}
