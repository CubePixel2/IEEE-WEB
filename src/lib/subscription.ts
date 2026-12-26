import { getCurrentUserSession } from "@/lib/auth";
import {
  evaluateSubscription,
  hasMinRole,
  type SubscriptionStatus,
  type UserRole,
} from "@/lib/rbac";

export { SUBSCRIPTION_PLANS, getPlanById, type SubscriptionPlan } from "@/lib/subscription-plans";

export interface ContentAccessResult {
  canViewFull: boolean;
  authenticated: boolean;
  role: UserRole | null;
  college: string;
  subscriptionStatus: SubscriptionStatus;
  subscriptionExpiresAt: string | null;
  isFreeRole: boolean;
  isMeaExempt: boolean;
  statusLabel: string;
  reason: string;
}

/**
 * Server-side gate checking whether the current visitor may view full opportunity
 * content (detailed descriptions, full Markdown body, and official external links).
 *
 * Free full access:
 * - ieee_pes_member (Free)
 * - tech, admin, dev (Included)
 * - ieee_execom when college is "MEA ENGINEERING COLLEGE" AND admin-verified (execom_verified = true)
 *
 * Paid subscription required:
 * - ieee_member (Always)
 * - ieee_execom until admin-verified as MEA Execom (or from any other college)
 * - Unauthenticated visitors
 */
export async function checkContentAccess(): Promise<ContentAccessResult> {
  const session = await getCurrentUserSession();

  if (!session) {
    return {
      canViewFull: false,
      authenticated: false,
      role: null,
      college: "",
      subscriptionStatus: "none",
      subscriptionExpiresAt: null,
      isFreeRole: false,
      isMeaExempt: false,
      statusLabel: "Subscription Required",
      reason:
        "Subscribe to unlock full details, eligibility instructions, and official application links.",
    };
  }

  const profile = session.profile;
  const evaluation = evaluateSubscription({
    role: profile.role,
    college: profile.college,
    execomVerified: profile.execom_verified,
    subscriptionStatus: profile.subscription_status,
    subscriptionExpiresAt: profile.subscription_expires_at,
  });

  const isFreeRole =
    profile.role === "ieee_pes_member" ||
    hasMinRole(profile.role, "tech") ||
    evaluation.isMeaExempt;

  return {
    canViewFull: evaluation.hasAccess,
    authenticated: true,
    role: profile.role,
    college: profile.college,
    subscriptionStatus: profile.subscription_status,
    subscriptionExpiresAt: profile.subscription_expires_at,
    isFreeRole,
    isMeaExempt: evaluation.isMeaExempt,
    statusLabel: evaluation.statusLabel,
    reason: evaluation.reason,
  };
}
