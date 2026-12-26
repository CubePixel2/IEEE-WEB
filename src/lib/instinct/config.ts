import type { UserRole } from "@/lib/rbac";

export type AssistantRoleScope = "public" | UserRole;

export interface InstinctRoleAgents {
  public: string;
  ieee_member: string;
  ieee_pes_member: string;
  ieee_execom: string;
  tech: string;
  admin: string;
  dev: string;
}

export interface InstinctSettings {
  enabled: boolean;
  publishableKey: string;
  floatingEnabled: boolean;
  defaultAgent: string;
  roleAgents: InstinctRoleAgents;
  welcomeTitle: string;
}

export const PLACEHOLDER_INSTINCT_KEY = "ist_pk_YOUR_KEY_HERE";

export const DEFAULT_INSTINCT_SETTINGS: InstinctSettings = {
  enabled: true,
  publishableKey:
    process.env.NEXT_PUBLIC_INSTINCT_PUBLISHABLE_KEY || PLACEHOLDER_INSTINCT_KEY,
  floatingEnabled: true,
  defaultAgent: "default",
  roleAgents: {
    public: "ieee-kerala-public",
    ieee_member: "ieee-kerala-member",
    ieee_pes_member: "ieee-kerala-member",
    ieee_execom: "ieee-kerala-execom",
    tech: "ieee-kerala-tech",
    admin: "ieee-kerala-admin",
    dev: "ieee-kerala-dev",
  },
  welcomeTitle: "Ask IEEE Kerala Hub AI",
};

export function isConfiguredPublishableKey(key: string | null | undefined): boolean {
  if (!key) return false;
  const trimmed = key.trim();
  return (
    trimmed.startsWith("ist_pk_") &&
    trimmed !== PLACEHOLDER_INSTINCT_KEY &&
    !trimmed.includes("YOUR_KEY") &&
    trimmed.length >= 16
  );
}

export interface RoleAssistantPreset {
  scope: AssistantRoleScope;
  badgeLabel: string;
  badgeClass: string;
  accessSummary: string;
  placeholder: string;
  welcomeTitle: string;
  starters: string[];
  capabilities: string[];
  systemHint: string;
}

export const ROLE_ASSISTANT_PRESETS: Record<AssistantRoleScope, RoleAssistantPreset> = {
  public: {
    scope: "public",
    badgeLabel: "Public Guide",
    badgeClass:
      "border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-800/70 dark:bg-sky-950/70 dark:text-sky-300",
    accessSummary: "Browse public events, scholarships, jobs & IEEE Kerala updates.",
    placeholder: "Ask about scholarships, events, jobs, or IEEE Kerala updates...",
    welcomeTitle: "How can I help you explore Kerala IEEE?",
    starters: [
      "What scholarships are open right now?",
      "Show upcoming hackathons & tech events in Kerala",
      "Latest IEEE PES Kerala Chapter updates",
      "How do I subscribe to unlock full opportunity details?",
    ],
    capabilities: [
      "Search verified public opportunities",
      "Track closing-soon deadlines",
      "Weekly digest & subscription info",
    ],
    systemHint:
      "Public visitor scope: answer only using published public opportunities, categories, and general hub guidance.",
  },
  ieee_member: {
    scope: "ieee_member",
    badgeLabel: "IEEE Member",
    badgeClass:
      "border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-800/70 dark:bg-sky-950/70 dark:text-sky-300",
    accessSummary: "Events, scholarships, jobs, IEEE updates & member briefings.",
    placeholder: "Ask about scholarships, events, jobs, or updates...",
    welcomeTitle: "How can I help?",
    starters: [
      "What scholarships are open right now?",
      "Show upcoming hackathons & tech events in Kerala",
      "Latest IEEE PES Kerala Chapter updates",
      "How do I subscribe to unlock full details?",
    ],
    capabilities: [
      "Query verified events, scholarships & jobs",
      "Summarize member-level briefings",
      "Read-only access (no admin/tech actions)",
    ],
    systemHint:
      "IEEE Member scope: assist with events, scholarships, jobs, IEEE updates, and member briefings. Read-only.",
  },
  ieee_pes_member: {
    scope: "ieee_pes_member",
    badgeLabel: "IEEE PES Member · Free",
    badgeClass:
      "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/70 dark:text-emerald-300",
    accessSummary: "Free PES track: power/energy updates, scholarships, events & research.",
    placeholder: "Ask about PES updates, power systems events, or scholarships...",
    welcomeTitle: "How can I help?",
    starters: [
      "Latest IEEE PES Kerala Chapter updates & contests",
      "Are there any power systems scholarships open?",
      "Summarize emerging tech trends in smart grids",
      "Show upcoming tech events in Kerala",
    ],
    capabilities: [
      "PES Chapter updates & paper contest info",
      "Scholarships, events & emerging tech briefs",
      "Read-only access (no posting or management)",
    ],
    systemHint:
      "IEEE PES Member scope: assist with IEEE PES updates, events, scholarships, and emerging tech. Read-only.",
  },
  ieee_execom: {
    scope: "ieee_execom",
    badgeLabel: "IEEE Execom",
    badgeClass:
      "border-violet-200 bg-violet-50 text-violet-800 dark:border-violet-800/70 dark:bg-violet-950/70 dark:text-violet-300",
    accessSummary: "Member + PES + internal Execom checklists, vTools & branch planning.",
    placeholder: "Ask about events, proposals, or checklists...",
    welcomeTitle: "How can I help?",
    starters: [
      "Show upcoming Kerala events to promote",
      "Draft an event proposal outline for a Student Branch",
      "What scholarships are closing soon?",
      "Latest IEEE & IEEE PES updates",
    ],
    capabilities: [
      "Access internal Execom announcements",
      "Help plan SB events & vTools reports",
      "Member + PES + Execom tier knowledge",
    ],
    systemHint:
      "IEEE Execom scope: access Member, PES, and Execom announcements, chapter ops, event planning, and vTools guidance.",
  },
  tech: {
    scope: "tech",
    badgeLabel: "Tech Team · Content Ops",
    badgeClass:
      "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/70 dark:text-amber-300",
    accessSummary: "Content drafting, formatting, verification triage & posting assistance.",
    placeholder: "Ask about opportunities, drafting, or summaries...",
    welcomeTitle: "How can I help?",
    starters: [
      "Draft a crisp summary for a 24-hour Kerala hackathon post",
      "Help format a Scholarship opportunity in Markdown",
      "List pending items in the verification queue",
      "Suggest tags & category for an IEEE PES paper contest",
    ],
    capabilities: [
      "Draft Jobs, Scholarships, Events & News posts",
      "Polish AI summaries & suggest categories/tags",
      "Inspect pending verification queue count",
    ],
    systemHint:
      "Tech Team scope: help draft, edit, categorize, and format content for Jobs, Scholarships, Events, News, and Role Announcements.",
  },
  admin: {
    scope: "admin",
    badgeLabel: "Admin · Full Management",
    badgeClass:
      "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/70 dark:text-rose-300",
    accessSummary: "Full content, users, subscriptions, subscribers, pipeline & AI settings.",
    placeholder: "Ask about stats, drafts, or updates...",
    welcomeTitle: "How can I help?",
    starters: [
      "Give me a live summary of hub stats & pending reviews",
      "Draft a weekly Monday newsletter intro for Kerala students",
      "Show latest published opportunities",
      "Draft an announcement for upcoming events",
    ],
    capabilities: [
      "Full live stats (posts, queue, subscribers, users)",
      "Content drafting & newsletter composition",
      "Role/subscription governance guidance",
    ],
    systemHint:
      "Admin scope: full management insights across opportunities, verification queue, users, subscriptions, data sources, and newsletters.",
  },
  dev: {
    scope: "dev",
    badgeLabel: "Dev · Full System",
    badgeClass:
      "border-cyan-200 bg-cyan-50 text-cyan-800 dark:border-cyan-800/70 dark:bg-cyan-950/70 dark:text-cyan-300",
    accessSummary: "Unrestricted system access: RBAC, RLS, AI keys, pipeline & diagnostics.",
    placeholder: "Ask about opportunities, stats, or drafts...",
    welcomeTitle: "How can I help?",
    starters: [
      "Report live database counts across all tables",
      "Show current AI configuration status",
      "Show latest published opportunities",
      "Draft a technical announcement or changelog note",
    ],
    capabilities: [
      "Full system diagnostics & table metrics",
      "RBAC & RLS verification overview",
      "Content, user & AI integration control",
    ],
    systemHint:
      "Dev scope: highest privilege tier with full access to system diagnostics, RBAC rules, Instinct AI settings, and content/user management.",
  },
};

export function normalizeInstinctSettings(raw: unknown): InstinctSettings {
  if (!raw || typeof raw !== "object") return DEFAULT_INSTINCT_SETTINGS;
  const obj = raw as Record<string, unknown>;
  const agents =
    obj.roleAgents && typeof obj.roleAgents === "object"
      ? (obj.roleAgents as Record<string, unknown>)
      : {};

  return {
    enabled: typeof obj.enabled === "boolean" ? obj.enabled : DEFAULT_INSTINCT_SETTINGS.enabled,
    publishableKey:
      typeof obj.publishableKey === "string" && obj.publishableKey.trim()
        ? obj.publishableKey.trim()
        : DEFAULT_INSTINCT_SETTINGS.publishableKey,
    floatingEnabled:
      typeof obj.floatingEnabled === "boolean"
        ? obj.floatingEnabled
        : DEFAULT_INSTINCT_SETTINGS.floatingEnabled,
    defaultAgent:
      typeof obj.defaultAgent === "string" && obj.defaultAgent.trim()
        ? obj.defaultAgent.trim()
        : DEFAULT_INSTINCT_SETTINGS.defaultAgent,
    welcomeTitle:
      typeof obj.welcomeTitle === "string" && obj.welcomeTitle.trim()
        ? obj.welcomeTitle.trim()
        : DEFAULT_INSTINCT_SETTINGS.welcomeTitle,
    roleAgents: {
      public:
        typeof agents.public === "string" && agents.public.trim()
          ? agents.public.trim()
          : DEFAULT_INSTINCT_SETTINGS.roleAgents.public,
      ieee_member:
        typeof agents.ieee_member === "string" && agents.ieee_member.trim()
          ? agents.ieee_member.trim()
          : DEFAULT_INSTINCT_SETTINGS.roleAgents.ieee_member,
      ieee_pes_member:
        typeof agents.ieee_pes_member === "string" && agents.ieee_pes_member.trim()
          ? agents.ieee_pes_member.trim()
          : DEFAULT_INSTINCT_SETTINGS.roleAgents.ieee_pes_member,
      ieee_execom:
        typeof agents.ieee_execom === "string" && agents.ieee_execom.trim()
          ? agents.ieee_execom.trim()
          : DEFAULT_INSTINCT_SETTINGS.roleAgents.ieee_execom,
      tech:
        typeof agents.tech === "string" && agents.tech.trim()
          ? agents.tech.trim()
          : DEFAULT_INSTINCT_SETTINGS.roleAgents.tech,
      admin:
        typeof agents.admin === "string" && agents.admin.trim()
          ? agents.admin.trim()
          : DEFAULT_INSTINCT_SETTINGS.roleAgents.admin,
      dev:
        typeof agents.dev === "string" && agents.dev.trim()
          ? agents.dev.trim()
          : DEFAULT_INSTINCT_SETTINGS.roleAgents.dev,
    },
  };
}
