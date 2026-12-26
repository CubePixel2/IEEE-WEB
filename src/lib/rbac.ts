export const ROLE_ORDER = [
  "ieee_member",
  "ieee_pes_member",
  "ieee_execom",
  "tech",
  "admin",
  "dev",
] as const;

export type UserRole = (typeof ROLE_ORDER)[number];

export type SubscriptionStatus = "none" | "active" | "expired" | "pending";

export const MEA_EXEMPTION_COLLEGE = "MEA ENGINEERING COLLEGE";

export interface RoleDefinition {
  id: UserRole;
  level: number;
  label: string;
  shortLabel: string;
  description: string;
  requiresSubscription: boolean;
  subscriptionNote: string;
  homePath: string;
  badgeClass: string;
  accentColor: string;
  capabilities: string[];
}

export const ROLE_DEFINITIONS: Record<UserRole, RoleDefinition> = {
  ieee_member: {
    id: "ieee_member",
    level: 1,
    label: "IEEE Member",
    shortLabel: "Member",
    description: "Standard IEEE student member with read-only access to verified opportunities and member briefings.",
    requiresSubscription: true,
    subscriptionNote: "Paid subscription required",
    homePath: "/",
    badgeClass:
      "border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-800/70 dark:bg-sky-950/70 dark:text-sky-300",
    accentColor: "#00629B",
    capabilities: [
      "View Member Hub & verified opportunities",
      "Read-only access (no posting or management)",
      "Access curated member resources & deadline digests",
    ],
  },
  ieee_pes_member: {
    id: "ieee_pes_member",
    level: 2,
    label: "IEEE PES Member",
    shortLabel: "PES Member",
    description: "Power & Energy Society member with complimentary access to Member + PES tracks.",
    requiresSubscription: false,
    subscriptionNote: "Free — no subscription required",
    homePath: "/",
    badgeClass:
      "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/70 dark:text-emerald-300",
    accentColor: "#059669",
    capabilities: [
      "Free access — no subscription needed",
      "View Member Hub + IEEE PES Portal",
      "Read-only access to PES contests, research & power news",
    ],
  },
  ieee_execom: {
    id: "ieee_execom",
    level: 3,
    label: "IEEE Execom",
    shortLabel: "Execom",
    description: "Executive committee officer accessing Member, PES, and Execom operational hubs.",
    requiresSubscription: true,
    subscriptionNote: "Paid subscription (free only for admin-verified MEA Execom)",
    homePath: "/",
    badgeClass:
      "border-violet-200 bg-violet-50 text-violet-800 dark:border-violet-800/70 dark:bg-violet-950/70 dark:text-violet-300",
    accentColor: "#6D28D9",
    capabilities: [
      "Access Member, PES & Execom leadership portals",
      "Free exception only for admin-verified MEA ENGINEERING COLLEGE Execom officers",
      "View vTools checklists, chapter guides & event playbooks",
    ],
  },
  tech: {
    id: "tech",
    level: 4,
    label: "Tech Team",
    shortLabel: "Tech",
    description: "Dedicated content operator who creates, edits, verifies, and deletes platform posts.",
    requiresSubscription: false,
    subscriptionNote: "Included (Staff role)",
    homePath: "/portal/tech",
    badgeClass:
      "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/70 dark:text-amber-300",
    accentColor: "#D97706",
    capabilities: [
      "Dedicated Content Management Studio (/portal/tech)",
      "Create, edit & delete Jobs, Scholarships, Events & News",
      "Review AI verification queue & manage data sources",
      "Access Member, PES & Execom portals",
    ],
  },
  admin: {
    id: "admin",
    level: 5,
    label: "Administrator",
    shortLabel: "Admin",
    description: "Full hub management covering users, role assignments, subscriptions, sources, and newsletters.",
    requiresSubscription: false,
    subscriptionNote: "Included (Management role)",
    homePath: "/admin",
    badgeClass:
      "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/70 dark:text-rose-300",
    accentColor: "#E11D48",
    capabilities: [
      "Full Admin Console (/admin) & Content Studio",
      "Manage user roles (up to Admin) & paid subscriptions",
      "Control AI pipeline, subscribers & weekly email digest",
      "Access all lower-tier portals",
    ],
  },
  dev: {
    id: "dev",
    level: 6,
    label: "Developer",
    shortLabel: "Dev",
    description: "Highest privilege tier with unrestricted system diagnostics, RBAC controls, and full access.",
    requiresSubscription: false,
    subscriptionNote: "Included (System owner)",
    homePath: "/dev",
    badgeClass:
      "border-cyan-200 bg-cyan-50 text-cyan-800 dark:border-cyan-800/70 dark:bg-cyan-950/70 dark:text-cyan-300",
    accentColor: "#0891B2",
    capabilities: [
      "Full system control & Developer Console (/portal/dev)",
      "Promote/manage all roles including Admin & Dev",
      "System env audit, RBAC matrix & cron diagnostics",
      "Unrestricted access to every portal & API",
    ],
  },
};

export interface PortalDefinition {
  id: UserRole;
  title: string;
  href: string;
  minRole: UserRole;
  tagline: string;
  requiresSubscriptionCheck: boolean;
}

export const PORTAL_LIST: PortalDefinition[] = [
  {
    id: "tech",
    title: "Tech Content Studio",
    href: "/portal/tech",
    minRole: "tech",
    tagline: "Create, edit & delete Jobs, Scholarships, Events & News",
    requiresSubscriptionCheck: false,
  },
  {
    id: "admin",
    title: "Admin Console",
    href: "/admin",
    minRole: "admin",
    tagline: "Full management: users, roles, subscriptions & pipeline",
    requiresSubscriptionCheck: false,
  },
  {
    id: "dev",
    title: "Dev Panel",
    href: "/dev",
    minRole: "dev",
    tagline: "Separate developer system control, RBAC diagnostics & env readiness",
    requiresSubscriptionCheck: false,
  },
];

export function isValidRole(role: string | null | undefined): role is UserRole {
  return !!role && (ROLE_ORDER as readonly string[]).includes(role);
}

export function getRoleLevel(role: UserRole | string | null | undefined): number {
  if (!isValidRole(role)) return 0;
  return ROLE_DEFINITIONS[role].level;
}

export function hasMinRole(
  userRole: UserRole | string | null | undefined,
  requiredRole: UserRole
): boolean {
  return getRoleLevel(userRole) >= getRoleLevel(requiredRole);
}

export function isMeaEngineeringCollege(college: string | null | undefined): boolean {
  if (!college) return false;
  return college.trim().replace(/\s+/g, " ").toUpperCase() === MEA_EXEMPTION_COLLEGE;
}

export interface SubscriptionEvaluation {
  hasAccess: boolean;
  isFree: boolean;
  isMeaExempt: boolean;
  reason: string;
  statusLabel: string;
}

/**
 * Evaluates subscription eligibility for a user profile.
 * Rules:
 * - ieee_pes_member, tech, admin, dev: free / included
 * - ieee_execom: free ONLY when college is "MEA ENGINEERING COLLEGE" AND execomVerified is true (admin-verified)
 * - ieee_member: requires active subscription
 */
export function evaluateSubscription(input: {
  role: UserRole;
  college?: string | null;
  execomVerified?: boolean | null;
  subscriptionStatus?: SubscriptionStatus | string | null;
  subscriptionExpiresAt?: string | null;
}): SubscriptionEvaluation {
  const { role, college, execomVerified, subscriptionStatus, subscriptionExpiresAt } = input;
  const isMea = isMeaEngineeringCollege(college);
  const meaExempt = role === "ieee_execom" && Boolean(execomVerified) && isMea;

  if (role === "ieee_pes_member") {
    return {
      hasAccess: true,
      isFree: true,
      isMeaExempt: false,
      reason: "IEEE PES Member access is completely free — no subscription required.",
      statusLabel: "Free Access",
    };
  }

  if (hasMinRole(role, "tech")) {
    return {
      hasAccess: true,
      isFree: true,
      isMeaExempt: false,
      reason: `${ROLE_DEFINITIONS[role].label} access is included with your team role.`,
      statusLabel: "Included",
    };
  }

  if (meaExempt) {
    return {
      hasAccess: true,
      isFree: true,
      isMeaExempt: true,
      reason: `Fee waived after admin verification of ${MEA_EXEMPTION_COLLEGE} IEEE Execom membership.`,
      statusLabel: "Free (Verified Execom)",
    };
  }

  const notExpired =
    !subscriptionExpiresAt || new Date(subscriptionExpiresAt).getTime() > Date.now();
  const isActive = subscriptionStatus === "active" && notExpired;

  if (isActive) {
    return {
      hasAccess: true,
      isFree: false,
      isMeaExempt: false,
      reason: subscriptionExpiresAt
        ? `Active paid subscription valid until ${new Date(subscriptionExpiresAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}.`
        : "Active paid subscription.",
      statusLabel: "Active",
    };
  }

  if (subscriptionStatus === "pending") {
    return {
      hasAccess: false,
      isFree: false,
      isMeaExempt: false,
      reason: "Your subscription payment verification is pending Admin approval.",
      statusLabel: "Pending Approval",
    };
  }

  if (subscriptionStatus === "expired" || (subscriptionStatus === "active" && !notExpired)) {
    return {
      hasAccess: false,
      isFree: false,
      isMeaExempt: false,
      reason: "Your subscription has expired. Renew to restore access to this tier.",
      statusLabel: "Expired",
    };
  }

  return {
    hasAccess: false,
    isFree: false,
    isMeaExempt: false,
    reason:
      role === "ieee_execom" && isMea
        ? "An active subscription is required until an administrator verifies your IEEE Execom membership."
        : role === "ieee_execom"
        ? "A paid subscription is required for Execom access (unless verified as MEA Execom by an administrator)."
        : "A paid subscription is required to access full member content.",
    statusLabel:
      role === "ieee_execom" && isMea ? "Verification Pending" : "Subscription Required",
  };
}

export function canAccessPortal(
  input: {
    role: UserRole;
    college?: string | null;
    execomVerified?: boolean | null;
    subscriptionStatus?: SubscriptionStatus | string | null;
    subscriptionExpiresAt?: string | null;
  },
  portalRole: UserRole
): { allowed: boolean; reason: string; needsSubscription: boolean } {
  if (!hasMinRole(input.role, portalRole)) {
    return {
      allowed: false,
      reason: `Requires ${ROLE_DEFINITIONS[portalRole].label} (level ${ROLE_DEFINITIONS[portalRole].level}) or higher. Your current role is ${ROLE_DEFINITIONS[input.role].label} (level ${ROLE_DEFINITIONS[input.role].level}).`,
      needsSubscription: false,
    };
  }

  // Staff+ roles (tech, admin, dev) always have access to lower portals
  if (hasMinRole(input.role, "tech")) {
    return { allowed: true, reason: "Included via staff role.", needsSubscription: false };
  }

  // ieee_pes_member portal is always free for ieee_pes_member and above
  if (portalRole === "ieee_pes_member") {
    return { allowed: true, reason: "Free IEEE PES tier.", needsSubscription: false };
  }

  // When an ieee_pes_member views the lower ieee_member portal, they are free-tier (no sub required)
  if (portalRole === "ieee_member" && input.role === "ieee_pes_member") {
    return { allowed: true, reason: "Unlocked via IEEE PES Member tier.", needsSubscription: false };
  }

  const sub = evaluateSubscription(input);
  if (!sub.hasAccess) {
    return {
      allowed: false,
      reason: sub.reason,
      needsSubscription: true,
    };
  }

  return { allowed: true, reason: sub.reason, needsSubscription: false };
}

export function getRoleHomePath(role: UserRole): string {
  return ROLE_DEFINITIONS[role]?.homePath ?? "/";
}

export function canManageRole(actorRole: UserRole, targetRole: UserRole): boolean {
  if (actorRole === "dev") return true;
  if (actorRole === "admin") return getRoleLevel(targetRole) <= getRoleLevel("admin");
  return false;
}
