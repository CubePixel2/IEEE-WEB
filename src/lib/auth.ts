import { createClient } from "@/lib/supabase/server";
import { hasMinRole, canAccessPortal, isValidRole } from "@/lib/rbac";
import type { UserProfile, UserRole } from "@/types/database";

export interface AuthUserContext {
  userId: string;
  email: string;
  profile: UserProfile;
}

// Keep AuthStaffContext exported as alias for existing imports
export type AuthStaffContext = AuthUserContext;

/**
 * Returns the authenticated user and their public.users RBAC profile,
 * or null if unauthenticated / missing profile.
 */
export async function getCurrentUserSession(): Promise<AuthUserContext | null> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) return null;

  const { data: profile, error: profileError } = await supabase
    .from("users")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile || !isValidRole(profile.role)) return null;

  return {
    userId: user.id,
    email: user.email || profile.email,
    profile: profile as UserProfile,
  };
}

/**
 * Checks whether the current session meets the minimum role tier.
 */
export async function getSessionWithMinRole(
  minRole: UserRole
): Promise<AuthUserContext | null> {
  const session = await getCurrentUserSession();
  if (!session) return null;
  if (!hasMinRole(session.profile.role, minRole)) return null;
  return session;
}

/**
 * Checks whether the current session can access a specific role portal
 * (including subscription and MEA Engineering College exemption rules).
 */
export async function getPortalSession(portalRole: UserRole): Promise<{
  session: AuthUserContext | null;
  authenticated: boolean;
  allowed: boolean;
  reason: string;
  needsSubscription: boolean;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      session: null,
      authenticated: false,
      allowed: false,
      reason: "Please sign in to access this portal.",
      needsSubscription: false,
    };
  }

  const session = await getCurrentUserSession();
  if (!session) {
    return {
      session: null,
      authenticated: true,
      allowed: false,
      reason: "Your account profile is not yet configured for portal access.",
      needsSubscription: false,
    };
  }

  const check = canAccessPortal(
    {
      role: session.profile.role,
      college: session.profile.college,
      execomVerified: session.profile.execom_verified,
      subscriptionStatus: session.profile.subscription_status,
      subscriptionExpiresAt: session.profile.subscription_expires_at,
    },
    portalRole
  );

  return {
    session,
    authenticated: true,
    ...check,
  };
}

/**
 * Verifies content/staff access: tech, admin, or dev.
 */
export async function getStaffSession(): Promise<AuthStaffContext | null> {
  return getSessionWithMinRole("tech");
}

/**
 * Verifies admin console access: admin or dev.
 */
export async function getAdminSession(): Promise<AuthUserContext | null> {
  return getSessionWithMinRole("admin");
}

/**
 * Verifies developer-only access: dev only.
 */
export async function getDevSession(): Promise<AuthUserContext | null> {
  return getSessionWithMinRole("dev");
}

export function verifyCronSecret(request: Request): boolean {
  const expected = process.env.CRON_SECRET;
  if (!expected) return false;
  const authHeader = request.headers.get("authorization");
  if (!authHeader) return false;
  return authHeader === `Bearer ${expected}`;
}
