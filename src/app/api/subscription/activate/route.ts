import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUserSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { evaluateSubscription } from "@/lib/rbac";
import { getPlanById } from "@/lib/subscription";

const activateSchema = z.object({
  planId: z.enum(["monthly", "semester", "annual"]),
});

/**
 * Activates a subscription plan for the currently authenticated user.
 * Uses the server-only Supabase service role client so public.users RLS
 * remains strictly locked against client-side privilege/subscription tampering.
 *
 * Replace the payment confirmation step below with your verified Stripe/Razorpay
 * checkout webhook before charging real money in production.
 */
export async function POST(request: Request) {
  try {
    const session = await getCurrentUserSession();
    if (!session) {
      return NextResponse.json(
        { error: "Please sign in before activating a subscription." },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = activateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please choose a valid plan." },
        { status: 400 }
      );
    }

    const plan = getPlanById(parsed.data.planId);
    if (!plan) {
      return NextResponse.json({ error: "Selected plan not found." }, { status: 404 });
    }

    // If the user already qualifies for free access, no charge/activation needed.
    const currentEval = evaluateSubscription({
      role: session.profile.role,
      college: session.profile.college,
      execomVerified: session.profile.execom_verified,
      subscriptionStatus: session.profile.subscription_status,
      subscriptionExpiresAt: session.profile.subscription_expires_at,
    });

    if (currentEval.isFree || currentEval.isMeaExempt) {
      return NextResponse.json({
        ok: true,
        alreadyFree: true,
        subscriptionStatus: session.profile.subscription_status,
        subscriptionExpiresAt: session.profile.subscription_expires_at,
        message: currentEval.reason,
      });
    }

    const adminClient = createAdminClient();
    if (!adminClient) {
      console.error("Subscription activation unavailable: missing server credentials.");
      return NextResponse.json(
        {
          error:
            "Subscription activation is temporarily unavailable. Please try again later or contact support.",
        },
        { status: 503 }
      );
    }

    const baseTime =
      session.profile.subscription_status === "active" &&
      session.profile.subscription_expires_at &&
      new Date(session.profile.subscription_expires_at).getTime() > Date.now()
        ? new Date(session.profile.subscription_expires_at).getTime()
        : Date.now();

    const expiresAt = new Date(
      baseTime + plan.durationDays * 24 * 60 * 60 * 1000
    ).toISOString();

    const { data, error } = await adminClient
      .from("users")
      .update({
        subscription_status: "active",
        subscription_expires_at: expiresAt,
      })
      .eq("id", session.userId)
      .select("id, role, subscription_status, subscription_expires_at")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || "Failed to activate subscription." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      planId: plan.id,
      planName: plan.name,
      subscriptionStatus: data.subscription_status,
      subscriptionExpiresAt: data.subscription_expires_at,
      message: `${plan.name} activated! Full content is now unlocked.`,
    });
  } catch (error) {
    console.error("POST /api/subscription/activate error:", error);
    return NextResponse.json(
      { error: "Unexpected server error while activating subscription." },
      { status: 500 }
    );
  }
}
