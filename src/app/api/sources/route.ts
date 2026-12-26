import { NextResponse } from "next/server";
import { z } from "zod";
import { getStaffSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getSafeExternalUrl, normalizeUrl } from "@/lib/utils";

const createSourceSchema = z.object({
  name: z.string().trim().min(2).max(160),
  url: z.string().trim().url("Please provide a valid URL.").max(500),
  category_id: z.string().uuid().nullable().optional(),
  source_type: z.enum(["webpage", "rss", "portal", "social"]).optional().default("webpage"),
  is_active: z.boolean().optional().default(true),
  scrape_frequency: z
    .enum(["hourly", "daily", "weekly", "manual"])
    .optional()
    .default("daily"),
});

export async function GET() {
  try {
    const staff = await getStaffSession();
    if (!staff) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("data_sources")
      .select("*, categories(id, name, slug, color)")
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ items: data ?? [] });
  } catch (error) {
    console.error("GET /api/sources error:", error);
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
    const parsed = createSourceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid source payload." },
        { status: 400 }
      );
    }

    const safeUrl = getSafeExternalUrl(parsed.data.url);
    if (!safeUrl) {
      return NextResponse.json(
        { error: "Only http:// and https:// source URLs are allowed." },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("data_sources")
      .insert({
        name: parsed.data.name,
        url: normalizeUrl(safeUrl),
        category_id: parsed.data.category_id ?? null,
        source_type: parsed.data.source_type,
        is_active: parsed.data.is_active,
        scrape_frequency: parsed.data.scrape_frequency,
        created_by: staff.userId,
      })
      .select("*, categories(id, name, slug, color)")
      .single();

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json(
          { error: "A data source with this URL already exists." },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ item: data }, { status: 201 });
  } catch (error) {
    console.error("POST /api/sources error:", error);
    return NextResponse.json({ error: "Unexpected server error." }, { status: 500 });
  }
}
