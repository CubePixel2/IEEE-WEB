import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUserSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { evaluateSubscription } from "@/lib/rbac";
import { getPlanById } from "@/lib/subscription";
import { getPaymentPublicConfig } from "@/lib/payments/razorpay";

const upiSubmitSchema = z.object({
  planId: z.enum(["monthly", "semester", "annual"]),
  utrNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{8,24}$/, "Enter a valid 8–24 character UPI UTR / Transaction Reference ID."),
  payerNote: z.string().trim().max(120).optional(),
});

export async function POST(request: Request) {
  try {
    const session = await getCurrentUserSession();
    if (!session) {
      return NextResponse.json(
        { error: "Please sign in before submitting payment details." },
        { status: 401 }
      );
    }

    const config = getPaymentPublicConfig();
    if (!config.upiEnabled) {
      return NextResponse.json(
        { error: "Direct UPI payment is not currently enabled." },
        { status: 503 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = upiSubmitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid UTR reference." },
        { status: 400 }
      );
    }

    const plan = getPlanById(parsed.data.planId);
    if (!plan) {
      return NextResponse.json({ error: "Selected plan not found." }, { status: 404 });
    }

    const adminClient = createAdminClient();
    if (!adminClient) {
      return NextResponse.json(
        { error: "Payment submission is temporarily unavailable." },
        { status: 503 }
      );
    }

    // Prevent reusing the same UTR across accounts/orders
    const { data: existingUtr } = await adminClient
      .from("payments")
      .select("id")
      .eq("utr_number", parsed.data.utrNumber)
      .neq("status", "rejected")
      .maybeSingle();

    if (existingUtr) {
      return NextResponse.json(
        { error: "This UTR / Transaction Reference ID has already been submitted." },
        { status: 409 }
      );
    }

    const { data: inserted, error: insertError } = await adminClient
      .from("payments")
      .insert({
        user_id: session.userId,
        plan_id: plan.id,
        amount_inr: plan.priceInr,
        method: "upi_manual",
        status: "pending_verification",
        utr_number: parsed.data.utrNumber,
        payer_note: parsed.data.payerNote || null,
      })
      .select("id, status, plan_id, amount_inr, utr_number")
      .single();

    if (insertError) {
      if (insertError.code === "23505") {
        return NextResponse.json(
          { error: "This UTR / Transaction Reference ID has already been submitted." },
          { status: 409 }
        );
      }
      console.error("POST /api/payments/upi/submit DB error:", insertError.message);
      return NextResponse.json(
        { error: "Could not submit your payment reference. Please try again." },
        { status: 500 }
      );
    }

    // Only set user status to pending if they do not already have an active subscription
    const currentEval = evaluateSubscription({
      role: session.profile.role,
      college: session.profile.college,
      execomVerified: session.profile.execom_verified,
      subscriptionStatus: session.profile.subscription_status,
      subscriptionExpiresAt: session.profile.subscription_expires_at,
    });

    if (!currentEval.hasAccess) {
      await adminClient
        .from("users")
        .update({ subscription_status: "pending" })
        .eq("id", session.userId);
    }

    return NextResponse.json({
      ok: true,
      payment: inserted,
      message:
        "Payment reference submitted! Your subscription will unlock as soon as our team verifies the transfer.",
    });
  } catch (err) {
    console.error("POST /api/payments/upi/submit error:", err);
    return NextResponse.json(
      { error: "Unexpected error submitting UPI payment." },
      { status: 500 }
    );
  }
}
