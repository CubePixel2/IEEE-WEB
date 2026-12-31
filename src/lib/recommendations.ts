import { cookies } from "next/headers";
import { getCurrentUserSession } from "@/lib/auth";
import { getDeadlineCountdown } from "@/lib/deadline";
import type { UserRole } from "@/lib/rbac";
import { createClient } from "@/lib/supabase/server";
import type { Opportunity } from "@/types/database";

export const RECENT_CATEGORIES_COOKIE = "ieee_recent_cats";

const ROLE_CATEGORY_AFFINITY: Record<UserRole, string[]> = {
  ieee_member: [
    "ieee-pes-updates",
    "scholarships",
    "tech-events-fests-workshops",
    "jobs-internships",
  ],
  ieee_pes_member: [
    "ieee-pes-updates",
    "emerging-tech-news",
    "scholarships",
    "tech-events-fests-workshops",
  ],
  ieee_execom: [
    "ieee-pes-updates",
    "tech-events-fests-workshops",
    "scholarships",
    "emerging-tech-news",
  ],
  tech: [
    "emerging-tech-news",
    "tech-events-fests-workshops",
    "jobs-internships",
    "ieee-pes-updates",
  ],
  admin: [
    "ieee-pes-updates",
    "emerging-tech-news",
    "scholarships",
    "tech-events-fests-workshops",
    "jobs-internships",
  ],
  dev: [
    "emerging-tech-news",
    "ieee-pes-updates",
    "jobs-internships",
    "tech-events-fests-workshops",
    "scholarships",
  ],
};

function parseRecentCategorySlugs(raw: string | undefined): string[] {
  if (!raw) return [];
  try {
    const decoded = decodeURIComponent(raw);
    return decoded
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter((s) => /^[a-z0-9-]+$/.test(s))
      .slice(0, 5);
  } catch {
    return [];
  }
}

export interface RecommendationsResult {
  isPersonalized: boolean;
  eyebrow: string;
  heading: string;
  description: string;
  viewAllHref: string;
  viewAllLabel: string;
  items: Opportunity[];
}

/**
 * Returns personalized recommendations for authenticated users based on role,
 * saved/bookmarked categories, email-alert interests, and recently viewed tracks.
 * Guests receive a Trending Opportunities feed instead.
 */
export async function getRecommendedOpportunities({
  limit = 6,
}: {
  limit?: number;
} = {}): Promise<RecommendationsResult> {
  const [session, supabase, cookieStore] = await Promise.all([
    getCurrentUserSession(),
    createClient(),
    cookies(),
  ]);

  const { data: poolData } = await supabase
    .from("opportunities")
    .select("*, categories(id, name, slug, color, icon)")
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(45);

  const pool = (poolData ?? []) as Opportunity[];
  const nowMs = Date.now();

  if (!session) {
    const trending = [...pool]
      .sort((a, b) => {
        const aExp = a.deadline && getDeadlineCountdown(a.deadline, nowMs).status === "expired" ? 1 : 0;
        const bExp = b.deadline && getDeadlineCountdown(b.deadline, nowMs).status === "expired" ? 1 : 0;
        if (aExp !== bExp) return aExp - bExp;
        const aFeat = a.is_featured ? 1 : 0;
        const bFeat = b.is_featured ? 1 : 0;
        if (aFeat !== bFeat) return bFeat - aFeat;
        return (b.view_count ?? 0) - (a.view_count ?? 0);
      })
      .slice(0, limit);

    return {
      isPersonalized: false,
      eyebrow: "Popular Right Now",
      heading: "Trending Opportunities",
      description:
        "Most-viewed and editor-highlighted opportunities currently open for Kerala students.",
      viewAllHref: "/opportunities?sort=popular",
      viewAllLabel: "View all trending",
      items: trending,
    };
  }

  // Load user's saved bookmarks to boost saved categories and avoid repeating saved items.
  const { data: bmData } = await supabase
    .from("bookmarks")
    .select("opportunity_id, opportunities(category_id)")
    .eq("user_id", session.userId)
    .order("created_at", { ascending: false })
    .limit(20);

  const savedOppIds = new Set<string>();
  const savedCategoryIds = new Set<string>();

  for (const row of (bmData ?? []) as unknown as Array<{
    opportunity_id: string;
    opportunities: { category_id: string } | { category_id: string }[] | null;
  }>) {
    savedOppIds.add(row.opportunity_id);
    const nested = Array.isArray(row.opportunities)
      ? row.opportunities[0]
      : row.opportunities;
    if (nested?.category_id) {
      savedCategoryIds.add(nested.category_id);
    }
  }

  const alertCategoryIds = new Set(session.profile.email_alert_categories ?? []);
  const recentSlugs = parseRecentCategorySlugs(
    cookieStore.get(RECENT_CATEGORIES_COOKIE)?.value
  );
  const roleAffinitySlugs = ROLE_CATEGORY_AFFINITY[session.profile.role] ?? [];

  const scoreItem = (opp: Opportunity): number => {
    let score = 0;
    const catSlug = opp.categories?.slug ?? "";

    // Saved / bookmarked category interest
    if (savedCategoryIds.has(opp.category_id)) {
      score += 35;
    }

    // Opted-in email alert category interest
    if (alertCategoryIds.has(opp.category_id)) {
      score += 30;
    }

    // Recently viewed category (most recent boosted highest)
    const viewedIdx = recentSlugs.indexOf(catSlug);
    if (viewedIdx !== -1) {
      score += 26 - viewedIdx * 3;
    }

    // Role affinity
    const roleIdx = roleAffinitySlugs.indexOf(catSlug);
    if (roleIdx !== -1) {
      score += Math.max(8, 20 - roleIdx * 3);
    }

    // High-quality & recency boosts
    if (opp.is_featured) score += 15;
    score += Math.min(10, Math.log10((opp.view_count ?? 0) + 1) * 4);

    if (opp.published_at) {
      const ageDays = (nowMs - Date.parse(opp.published_at)) / (1000 * 60 * 60 * 24);
      if (ageDays <= 7) score += 10;
      else if (ageDays <= 21) score += 5;
    }

    // Prefer open/upcoming items over expired ones
    if (opp.deadline && getDeadlineCountdown(opp.deadline, nowMs).status === "expired") {
      score -= 40;
    }

    return score;
  };

  // Prefer fresh (not yet bookmarked) opportunities first; fall back if pool is tiny.
  const freshPool = pool.filter((o) => !savedOppIds.has(o.id));
  const candidatePool = freshPool.length >= limit ? freshPool : pool;

  const recommended = [...candidatePool]
    .sort((a, b) => scoreItem(b) - scoreItem(a))
    .slice(0, limit);

  return {
    isPersonalized: true,
    eyebrow: "Tailored For You",
    heading: "Recommended for You",
    description:
      "Curated picks based on your membership track, saved items, and topics you explore.",
    viewAllHref: "/opportunities",
    viewAllLabel: "View all",
    items: recommended,
  };
}
