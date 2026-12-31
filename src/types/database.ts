import type { UserRole, SubscriptionStatus } from "@/lib/rbac";
export type { UserRole, SubscriptionStatus };
export type OpportunityStatus = "draft" | "pending" | "published" | "rejected";
export type QueueStatus = "pending" | "approved" | "rejected";
export type SourceType = "webpage" | "rss" | "portal" | "social";
export type ScrapeFrequency = "hourly" | "daily" | "weekly" | "manual";
export type SourceStatus = "never" | "success" | "error" | "running";

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  color: string;
  display_order: number;
  created_at: string;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  college: string;
  subscription_status: SubscriptionStatus;
  subscription_expires_at: string | null;
  ieee_member_id: string;
  execom_position: string;
  execom_verified: boolean;
  role_reviewed: boolean;
  email_alerts_enabled?: boolean;
  email_alert_expiring_enabled?: boolean;
  email_alert_categories?: string[];
  created_at: string;
  updated_at: string;
}

export interface EmailAlertLog {
  id: string;
  user_id: string | null;
  recipient_email: string;
  alert_type: "new_opportunity" | "expiring_soon";
  opportunity_id: string | null;
  subject: string;
  status: "sent" | "simulated" | "failed";
  error_message: string | null;
  sent_at: string;
}

export interface SuccessStory {
  id: string;
  student_name: string;
  college: string;
  achievement: string;
  quote: string;
  is_featured: boolean;
  is_published: boolean;
  display_order: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface RoleAnnouncement {
  id: string;
  title: string;
  body: string;
  min_role: UserRole;
  tag: string;
  is_pinned: boolean;
  action_url: string | null;
  action_label: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface DataSource {
  id: string;
  name: string;
  url: string;
  category_id: string | null;
  source_type: SourceType;
  is_active: boolean;
  scrape_frequency: ScrapeFrequency;
  last_scraped_at: string | null;
  last_status: SourceStatus;
  last_error: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  categories?: Pick<Category, "id" | "name" | "slug" | "color"> | null;
}

export interface Opportunity {
  id: string;
  title: string;
  slug: string;
  summary: string;
  full_content: string;
  source_url: string | null;
  source_name: string | null;
  image_url: string | null;
  category_id: string;
  status: OpportunityStatus;
  is_featured: boolean;
  deadline: string | null;
  event_date: string | null;
  location: string | null;
  organizer: string | null;
  tags: string[];
  content_hash: string | null;
  view_count: number;
  published_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  categories?: Pick<Category, "id" | "name" | "slug" | "color" | "icon"> | null;
}

export interface VerificationQueueItem {
  id: string;
  opportunity_id: string | null;
  data_source_id: string | null;
  title: string;
  raw_content: string;
  ai_summary: string;
  edited_summary: string | null;
  source_url: string;
  source_name: string | null;
  suggested_category_id: string | null;
  ai_confidence: number | null;
  ai_tags: string[];
  deadline: string | null;
  event_date: string | null;
  location: string | null;
  organizer: string | null;
  content_hash: string | null;
  is_duplicate: boolean;
  duplicate_of_id: string | null;
  duplicate_reason: string | null;
  status: QueueStatus;
  reviewer_notes: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
  categories?: Pick<Category, "id" | "name" | "slug" | "color"> | null;
}

export interface Subscriber {
  id: string;
  email: string;
  full_name: string;
  college: string;
  is_active: boolean;
  whatsapp_number: string | null;
  whatsapp_opt_in: boolean;
  unsubscribe_token: string;
  subscribed_at: string;
  unsubscribed_at: string | null;
}

export interface PipelineRun {
  id: string;
  trigger_type: "manual" | "cron" | "single_url";
  status: "running" | "completed" | "failed";
  sources_scanned: number;
  items_found: number;
  items_queued: number;
  duplicates_flagged: number;
  error_message: string | null;
  started_by: string | null;
  started_at: string;
  completed_at: string | null;
}

export interface NewsletterLog {
  id: string;
  subject: string;
  recipient_count: number;
  opportunity_ids: string[];
  status: "sent" | "simulated" | "failed";
  error_message: string | null;
  sent_at: string;
}

export const CATEGORY_STYLE_MAP: Record<
  string,
  {
    badgeBg: string;
    badgeText: string;
    ring: string;
    accent: string;
    shortLabel: string;
  }
> = {
  "ieee-pes-updates": {
    badgeBg: "bg-sky-100 dark:bg-sky-950/70",
    badgeText: "text-sky-800 dark:text-sky-300",
    ring: "border-sky-200 dark:border-sky-800/60",
    accent: "text-[#00629B] dark:text-sky-400",
    shortLabel: "IEEE & PES",
  },
  "emerging-tech-news": {
    badgeBg: "bg-teal-100 dark:bg-teal-950/70",
    badgeText: "text-teal-800 dark:text-teal-300",
    ring: "border-teal-200 dark:border-teal-800/60",
    accent: "text-teal-700 dark:text-teal-400",
    shortLabel: "Emerging Tech",
  },
  scholarships: {
    badgeBg: "bg-amber-100 dark:bg-amber-950/70",
    badgeText: "text-amber-800 dark:text-amber-300",
    ring: "border-amber-200 dark:border-amber-800/60",
    accent: "text-amber-700 dark:text-amber-400",
    shortLabel: "Scholarships",
  },
  "tech-events-fests-workshops": {
    badgeBg: "bg-violet-100 dark:bg-violet-950/70",
    badgeText: "text-violet-800 dark:text-violet-300",
    ring: "border-violet-200 dark:border-violet-800/60",
    accent: "text-violet-700 dark:text-violet-400",
    shortLabel: "Events & Fests",
  },
  "jobs-internships": {
    badgeBg: "bg-rose-100 dark:bg-rose-950/70",
    badgeText: "text-rose-800 dark:text-rose-300",
    ring: "border-rose-200 dark:border-rose-800/60",
    accent: "text-rose-700 dark:text-rose-400",
    shortLabel: "Jobs",
  },
};
