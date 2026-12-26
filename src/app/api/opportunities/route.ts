import { NextResponse } from "next/server";
import { z } from "zod";
import { getStaffSession } from "@/lib/auth";
import { checkContentAccess } from "@/lib/subscription";
import { createClient } from "@/lib/supabase/server";
import { getSafeExternalUrl, normalizeUrl, simpleHash, slugify } from "@/lib/utils";

const listQuerySchema = z.object({
  category: z.string().trim().max(80).optional(),
  search: z.string().trim().max(120).optional(),
  sort: z.enum(["newest", "deadline", "popular"]).default("newest"),
  upcoming: z.enum(["true", "false", "1", "0"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
});

const isoDateNullable = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Dates must use YYYY-MM-DD format.")
  .nullable()
  .optional();

const createOpportunitySchema = z.object({
  title: z.string().trim().min(3).max(220),
  summary: z.string().trim().min(10).max(1200),
  full_content: z.string().max(30000).optional().default(""),
  source_url: z.string().trim().max(500).nullable().optional(),
  source_name: z.string().trim().max(120).nullable().optional(),
  image_url: z.string().trim().max(500).nullable().optional(),
  category_id: z.string().uuid("Valid category_id is required."),
  status: z.enum(["draft", "pending", "published", "rejected"]).optional().default("draft"),
  is_featured: z.boolean().optional().default(false),
  deadline: isoDateNullable,
  event_date: isoDateNullable,
  location: z.string().trim().max(160).nullable().optional(),
  organizer: z.string().trim().max(160).nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(32)).max(8).optional().default([]),
});

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const parsed = listQuerySchema.safeParse({
      category: searchParams.get("category") ?? undefined,
      search: searchParams.get("search") ?? undefined,
      sort: searchParams.get("sort") ?? undefined,
      upcoming: searchParams.get("upcoming") ?? undefined,
      page: searchParams.get("page") ?? undefined,
      pageSize: searchParams.get("pageSize") ?? undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid query parameters." },
        { status: 400 }
      );
    }

    const { category, search, sort, upcoming, page, pageSize } = parsed.data;
    const supabase = await createClient();

    let categoryId: string | null = null;
    if (category) {
      const { data: catRow } = await supabase
        .from("categories")
        .select("id")
        .eq("slug", category)
        .maybeSingle();

      if (!catRow) {
        return NextResponse.json({
          items: [],
          total: 0,
          page,
          pageSize,
          totalPages: 0,
        });
      }
      categoryId = catRow.id as string;
    }

    let query = supabase
      .from("opportunities")
      .select("*, categories(id, name, slug, color, icon)", { count: "exact" })
      .eq("status", "published");

    if (categoryId) {
      query = query.eq("category_id", categoryId);
    }

    if (search) {
      const safeLike = search.replace(/[%_,()]/g, "").trim();
      if (safeLike) {
        query = query.or(
          `title.ilike.%${safeLike}%,summary.ilike.%${safeLike}%,organizer.ilike.%${safeLike}%,location.ilike.%${safeLike}%`
        );
      }
    }

    if (upcoming === "true" || upcoming === "1") {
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

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    const { data, count, error } = await query.range(from, to);

    if (error) {
      console.error("GET /api/opportunities DB error:", error.message);
      return NextResponse.json({ error: "Unable to load opportunities." }, { status: 500 });
    }

    const total = count ?? 0;
    const access = await checkContentAccess();
    const safeItems = (data ?? []).map((item) =>
      access.canViewFull
        ? { ...item, is_locked: false }
        : {
            ...item,
            full_content: "",
            source_url: null,
            is_locked: true,
          }
    );

    return NextResponse.json({
      items: safeItems,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
      subscriptionLocked: !access.canViewFull,
    });
  } catch (error) {
    console.error("GET /api/opportunities error:", error);
    return NextResponse.json({ error: "Unexpected server error." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const staff = await getStaffSession();
    if (!staff) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const parsed = createOpportunitySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid opportunity payload." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const safeSourceUrl = input.source_url
      ? getSafeExternalUrl(input.source_url)
      : null;
    if (input.source_url && !safeSourceUrl) {
      return NextResponse.json(
        { error: "source_url must be a valid http:// or https:// URL." },
        { status: 400 }
      );
    }

    const safeImageUrl = input.image_url
      ? getSafeExternalUrl(input.image_url)
      : null;
    if (input.image_url && !safeImageUrl) {
      return NextResponse.json(
        { error: "image_url must be a valid http:// or https:// URL." },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const baseSlug = slugify(input.title) || "opportunity";
    const { data: existingSlug } = await supabase
      .from("opportunities")
      .select("id")
      .eq("slug", baseSlug)
      .maybeSingle();

    const uniqueSlug = existingSlug
      ? `${baseSlug.slice(0, 72)}-${Date.now().toString(36)}`
      : baseSlug;

    const normalizedSource = safeSourceUrl ? normalizeUrl(safeSourceUrl) : null;
    const contentHash = simpleHash(
      `${input.title} ${normalizedSource ?? ""} ${input.full_content.slice(0, 4000)}`
    );

    const { data, error } = await supabase
      .from("opportunities")
      .insert({
        title: input.title,
        slug: uniqueSlug,
        summary: input.summary,
        full_content: input.full_content,
        source_url: normalizedSource,
        source_name: input.source_name || null,
        image_url: safeImageUrl,
        category_id: input.category_id,
        status: input.status,
        is_featured: input.is_featured,
        deadline: input.deadline ?? null,
        event_date: input.event_date ?? null,
        location: input.location || null,
        organizer: input.organizer || null,
        tags: input.tags,
        content_hash: contentHash,
        published_at: input.status === "published" ? new Date().toISOString() : null,
        created_by: staff.userId,
      })
      .select("*, categories(id, name, slug, color, icon)")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ item: data }, { status: 201 });
  } catch (error) {
    console.error("POST /api/opportunities error:", error);
    return NextResponse.json({ error: "Unexpected server error." }, { status: 500 });
  }
}
