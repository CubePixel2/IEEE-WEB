import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession, getStaffSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getSafeExternalUrl, normalizeUrl } from "@/lib/utils";

const uuidSchema = z.string().uuid("Invalid data source ID.");

const updateSourceSchema = z
  .object({
    name: z.string().trim().min(2).max(160).optional(),
    url: z.string().trim().url("Please provide a valid URL.").max(500).optional(),
    category_id: z.string().uuid().nullable().optional(),
    source_type: z.enum(["webpage", "rss", "portal", "social"]).optional(),
    is_active: z.boolean().optional(),
    scrape_frequency: z.enum(["hourly", "daily", "weekly", "manual"]).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update.",
  });

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const staff = await getStaffSession();
    if (!staff) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { id } = await params;
    const idCheck = uuidSchema.safeParse(id);
    if (!idCheck.success) {
      return NextResponse.json({ error: idCheck.error.issues[0].message }, { status: 400 });
    }

    const body = await request.json().catch(() => null);
    const parsed = updateSourceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid source update payload." },
        { status: 400 }
      );
    }

    const updates: Record<string, unknown> = { ...parsed.data };
    if (parsed.data.url) {
      const safeUrl = getSafeExternalUrl(parsed.data.url);
      if (!safeUrl) {
        return NextResponse.json(
          { error: "Only http:// and https:// source URLs are allowed." },
          { status: 400 }
        );
      }
      updates.url = normalizeUrl(safeUrl);
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("data_sources")
      .update(updates)
      .eq("id", id)
      .select("*, categories(id, name, slug, color)")
      .maybeSingle();

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json(
          { error: "Another data source already uses this URL." },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (!data) {
      return NextResponse.json({ error: "Data source not found." }, { status: 404 });
    }

    return NextResponse.json({ item: data });
  } catch (error) {
    console.error("PATCH /api/sources/[id] error:", error);
    return NextResponse.json({ error: "Unexpected server error." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden. Admin or Dev role required." }, { status: 403 });
    }

    const { id } = await params;
    const idCheck = uuidSchema.safeParse(id);
    if (!idCheck.success) {
      return NextResponse.json({ error: idCheck.error.issues[0].message }, { status: 400 });
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("data_sources")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (!data) {
      return NextResponse.json({ error: "Data source not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true, id: data.id });
  } catch (error) {
    console.error("DELETE /api/sources/[id] error:", error);
    return NextResponse.json({ error: "Unexpected server error." }, { status: 500 });
  }
}
