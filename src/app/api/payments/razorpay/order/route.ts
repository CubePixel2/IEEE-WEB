import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUserSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { evaluateSubscription } from "@/lib/rbac";
import { getPlanById } from "@/lib/subscription";
import {
  createRazorpayOrder,
  getPaymentPublicConfig,
} from "@/lib/payments/razorpay";

const orderSchema = z.object({
  planId: z.enum(["monthly", "semester", "annual"]),
});

export async function POST(request: Request) {
  try {
    const session = await getCurrentUserSession();
    if (!session) {
      return NextResponse.json(
        { error: "Please sign in before starting payment." },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = orderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please select a valid plan." }, { status: 400 });
    }

    const plan = getPlanById(parsed.data.planId);
    if (!plan) {
      return NextResponse.json({ error: "Selected plan not found." }, { status: 404 });
    }

    const currentEval = evaluateSubscription({
      role: session.profile.role,
      college: session.profile.college,
      execomVerified: session.profile.execom_verified,
      subscriptionStatus: session.profile.subscription_status,
      subscriptionExpiresAt: session.profile.subscription_expires_at,
    });

    if (currentEval.isFree || currentEval.isMeaExempt) {
      return NextResponse.json({
        alreadyFree: true,
        message: currentEval.reason,
      });
    }

    const paymentConfig = getPaymentPublicConfig();
    if (!paymentConfig.razorpayEnabled || !paymentConfig.razorpayKeyId) {
      return NextResponse.json(
        { error: "Online checkout is currently unavailable. Please use Direct UPI QR." },
        { status: 503 }
      );
    }

    const adminClient = createAdminClient();
    if (!adminClient) {
      return NextResponse.json(
        { error: "Payments are temporarily unavailable. Please try again later." },
        { status: 503 }
      );
    }

    const receipt = `ieee_${plan.id}_${Date.now()}`;
    const order = await createRazorpayOrder({
      amountInr: plan.priceInr,
      receipt,
      notes: {
        user_id: session.userId,
        plan_id: plan.id,
        email: session.email,
      },
    });

    const { error: insertError } = await adminClient.from("payments").insert({
      user_id: session.userId,
      plan_id: plan.id,
      amount_inr: plan.priceInr,
      method: "razorpay",
      status: "created",
      razorpay_order_id: order.id,
    });

    if (insertError) {
      console.error("Failed to persist payment order:", insertError.message);
      return NextResponse.json(
        { error: "Unable to record payment order. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      orderId: order.id,
      amountPaise: order.amount,
      currency: order.currency,
      keyId: paymentConfig.razorpayKeyId,
      plan: {
        id: plan.id,
        name: plan.name,
        priceInr: plan.priceInr,
      },
      prefill: {
        name: session.profile.full_name || "",
        email: session.email,
      },
    });
  } catch (err) {
    console.error("POST /api/payments/razorpay/order error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not start payment checkout." },
      { status: 500 }
    );
  }
}
