import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPlanById } from "@/lib/subscription";
import { grantSubscriptionDays } from "@/lib/payments/razorpay";

const reviewSchema = z.object({
  id: z.string().uuid(),
  action: z.enum(["approve", "reject"]),
});

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Admin or Dev access required." }, { status: 403 });
  }

  const adminClient = createAdminClient();
  if (!adminClient) {
    return NextResponse.json(
      { error: "Server credentials are not configured." },
      { status: 503 }
    );
  }

  const { data, error } = await adminClient
    .from("payments")
    .select(
      "id, user_id, plan_id, amount_inr, method, status, razorpay_order_id, razorpay_payment_id, utr_number, payer_note, reviewed_by, reviewed_at, created_at, users:user_id(full_name, email, college, ieee_member_id, subscription_status)"
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    console.error("GET /api/admin/payments error:", error.message);
    return NextResponse.json({ error: "Unable to load payments." }, { status: 500 });
  }

  return NextResponse.json({ items: data ?? [] });
}

export async function PATCH(request: Request) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Admin or Dev access required." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid review payload." },
      { status: 400 }
    );
  }

  const adminClient = createAdminClient();
  if (!adminClient) {
    return NextResponse.json(
      { error: "Server credentials are not configured." },
      { status: 503 }
    );
  }

  const { data: payment, error: lookupError } = await adminClient
    .from("payments")
    .select("id, user_id, plan_id, status")
    .eq("id", parsed.data.id)
    .maybeSingle();

  if (lookupError || !payment) {
    return NextResponse.json({ error: "Payment record not found." }, { status: 404 });
  }

  if (payment.status === "paid") {
    return NextResponse.json({ error: "Payment is already approved." }, { status: 409 });
  }

  if (parsed.data.action === "approve") {
    const plan = getPlanById(payment.plan_id);
    if (!plan) {
      return NextResponse.json({ error: "Plan not found." }, { status: 400 });
    }

    const { error: updateError } = await adminClient
      .from("payments")
      .update({
        status: "paid",
        reviewed_by: admin.userId,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", payment.id);

    if (updateError) {
      return NextResponse.json({ error: "Could not approve payment." }, { status: 500 });
    }

    await grantSubscriptionDays(adminClient, payment.user_id, plan.durationDays);
    return NextResponse.json({
      ok: true,
      status: "paid",
      message: `Approved ${plan.name} and unlocked subscription.`,
    });
  }

  // Reject flow
  const { error: rejectError } = await adminClient
    .from("payments")
    .update({
      status: "rejected",
      reviewed_by: admin.userId,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", payment.id);

  if (rejectError) {
    return NextResponse.json({ error: "Could not reject payment." }, { status: 500 });
  }

  // Reset pending subscription status back to none if no other active subscription
  const { data: userRow } = await adminClient
    .from("users")
    .select("subscription_status")
    .eq("id", payment.user_id)
    .maybeSingle();

  if (userRow?.subscription_status === "pending") {
    await adminClient
      .from("users")
      .update({ subscription_status: "none" })
      .eq("id", payment.user_id);
  }

  return NextResponse.json({
    ok: true,
    status: "rejected",
    message: "Payment rejected.",
  });
}
