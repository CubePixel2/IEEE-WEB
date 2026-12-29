export type DeadlineFilter = "all" | "upcoming" | "week" | "month" | "expired";
export type SortOption = "newest" | "deadline" | "relevant" | "popular";

export const DEADLINE_OPTIONS: { value: DeadlineFilter; label: string }[] = [
  { value: "all", label: "All Deadlines" },
  { value: "upcoming", label: "Upcoming" },
  { value: "week", label: "This Week" },
  { value: "month", label: "This Month" },
  { value: "expired", label: "Expired" },
];

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "newest", label: "Latest" },
  { value: "deadline", label: "Deadline Soonest" },
  { value: "relevant", label: "Most Relevant" },
  { value: "popular", label: "Most Viewed" },
];

export function parseDeadlineFilter(
  raw?: string | null,
  legacyUpcoming?: string | null
): DeadlineFilter {
  if (raw === "upcoming" || raw === "week" || raw === "month" || raw === "expired") {
    return raw;
  }
  if (legacyUpcoming === "true" || legacyUpcoming === "1") {
    return "upcoming";
  }
  return "all";
}

export function parseSortOption(raw?: string | null): SortOption {
  if (raw === "deadline" || raw === "relevant" || raw === "popular") {
    return raw;
  }
  return "newest";
}

export function getIsoDateOffset(daysFromToday: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysFromToday);
  return date.toISOString().slice(0, 10);
}

export function getDeadlineLabel(filter: DeadlineFilter): string {
  return DEADLINE_OPTIONS.find((d) => d.value === filter)?.label ?? "All Deadlines";
}

export function getSortLabel(sort: SortOption): string {
  return SORT_OPTIONS.find((s) => s.value === sort)?.label ?? "Latest";
}

export function scoreOpportunityRelevance(
  item: {
    title?: string | null;
    summary?: string | null;
    full_content?: string | null;
    organizer?: string | null;
    location?: string | null;
    is_featured?: boolean | null;
  },
  query: string
): number {
  const q = query.trim().toLowerCase();
  if (!q) return item.is_featured ? 1 : 0;

  let score = 0;
  const title = (item.title ?? "").toLowerCase();
  const summary = (item.summary ?? "").toLowerCase();
  const content = (item.full_content ?? "").toLowerCase();
  const organizer = (item.organizer ?? "").toLowerCase();
  const location = (item.location ?? "").toLowerCase();

  if (title === q) score += 12;
  else if (title.startsWith(q)) score += 8;
  else if (title.includes(q)) score += 5;

  if (summary.includes(q)) score += 3;
  if (organizer.includes(q) || location.includes(q)) score += 2;
  if (content.includes(q)) score += 1;
  if (item.is_featured) score += 1;

  // Token-level bonus for multi-word queries
  const tokens = q.split(/\s+/).filter((t) => t.length >= 2);
  if (tokens.length > 1) {
    for (const token of tokens) {
      if (title.includes(token)) score += 2;
      else if (summary.includes(token)) score += 1;
    }
  }

  return score;
}
