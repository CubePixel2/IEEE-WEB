import { createClient } from "@/lib/supabase/server";
import type { Category, Opportunity } from "@/types/database";

export async function getCategories(): Promise<(Category & { count: number })[]> {
  const supabase = await createClient();
  const [{ data: categories }, { data: opps }] = await Promise.all([
    supabase.from("categories").select("*").order("display_order", { ascending: true }),
    supabase.from("opportunities").select("category_id").eq("status", "published"),
  ]);

  const countMap = new Map<string, number>();
  (opps ?? []).forEach((row) => {
    countMap.set(row.category_id, (countMap.get(row.category_id) ?? 0) + 1);
  });

  return ((categories ?? []) as Category[]).map((cat) => ({
    ...cat,
    count: countMap.get(cat.id) ?? 0,
  }));
}

export async function getFeaturedOpportunities(limit = 5): Promise<Opportunity[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("opportunities")
    .select("*, categories(id, name, slug, color, icon)")
    .eq("status", "published")
    .eq("is_featured", true)
    .order("published_at", { ascending: false })
    .limit(limit);

  return (data ?? []) as Opportunity[];
}

export interface OpportunityQueryOptions {
  categorySlug?: string;
  search?: string;
  sort?: "newest" | "deadline" | "popular";
  upcomingOnly?: boolean;
  page?: number;
  pageSize?: number;
}

export async function getOpportunities(options: OpportunityQueryOptions = {}) {
  const {
    categorySlug,
    search,
    sort = "newest",
    upcomingOnly = false,
    page = 1,
    pageSize = 9,
  } = options;

  const supabase = await createClient();
  let category: Category | null = null;

  if (categorySlug) {
    const { data: catData } = await supabase
      .from("categories")
      .select("*")
      .eq("slug", categorySlug)
      .maybeSingle();
    category = (catData as Category) ?? null;
    if (!category) {
      return { items: [] as Opportunity[], total: 0, page, pageSize, totalPages: 0, category: null };
    }
  }

  let query = supabase
    .from("opportunities")
    .select("*, categories(id, name, slug, color, icon)", { count: "exact" })
    .eq("status", "published");

  if (category) {
    query = query.eq("category_id", category.id);
  }

  const trimmed = search?.trim();
  if (trimmed) {
    // Use PostgreSQL safe full-text search or sanitized ilike
    const safeLike = trimmed.replace(/[%_,]/g, "");
    if (safeLike) {
      query = query.or(
        `title.ilike.%${safeLike}%,summary.ilike.%${safeLike}%,organizer.ilike.%${safeLike}%,location.ilike.%${safeLike}%`
      );
    }
  }

  if (upcomingOnly) {
    const today = new Date().toISOString().slice(0, 10);
    query = query.or(`deadline.gte.${today},event_date.gte.${today}`);
  }

  if (sort === "deadline") {
    query = query.order("deadline", { ascending: true, nullsFirst: false });
  } else if (sort === "popular") {
    query = query.order("view_count", { ascending: false });
  } else {
    query = query.order("published_at", { ascending: false });
  }

  const safePage = Math.max(1, page);
  const from = (safePage - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, count } = await query.range(from, to);
  const total = count ?? 0;

  return {
    items: (data ?? []) as Opportunity[],
    total,
    page: safePage,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
    category,
  };
}

export async function getOpportunityBySlug(slug: string): Promise<Opportunity | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("opportunities")
    .select("*, categories(id, name, slug, color, icon)")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  return (data as Opportunity) ?? null;
}

export async function getRelatedOpportunities(
  categoryId: string,
  excludeId: string,
  limit = 3
): Promise<Opportunity[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("opportunities")
    .select("*, categories(id, name, slug, color, icon)")
    .eq("status", "published")
    .eq("category_id", categoryId)
    .neq("id", excludeId)
    .order("published_at", { ascending: false })
    .limit(limit);

  return (data ?? []) as Opportunity[];
}

export async function getPublicStats() {
  const supabase = await createClient();
  const [
    { count: publishedCount },
    { count: categoriesCount },
    { count: sourcesHint },
  ] = await Promise.all([
    supabase.from("opportunities").select("id", { count: "exact", head: true }).eq("status", "published"),
    supabase.from("categories").select("id", { count: "exact", head: true }),
    supabase.from("opportunities").select("source_name", { count: "exact", head: true }).eq("status", "published").not("source_name", "is", null),
  ]);

  return {
    publishedCount: publishedCount ?? 0,
    categoriesCount: categoriesCount ?? 4,
    verifiedItems: sourcesHint ?? 0,
  };
}
