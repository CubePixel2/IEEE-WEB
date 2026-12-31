import { NextResponse } from "next/server";
import { z } from "zod";
import { getStaffSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendNewOpportunityAlerts } from "@/lib/newsletter/alerts";
import { getSafeExternalUrl, normalizeUrl } from "@/lib/utils";
import type { Opportunity } from "@/types/database";

const uuidSchema = z.string().uuid("Invalid opportunity ID.");

const isoDateNullable = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Dates must use YYYY-MM-DD format.")
  .nullable()
  .optional();

const updateOpportunitySchema = z
  .object({
    title: z.string().trim().min(3).max(220).optional(),
    summary: z.string().trim().min(10).max(1200).optional(),
    full_content: z.string().max(30000).optional(),
    source_url: z.string().trim().max(500).nullable().optional(),
    source_name: z.string().trim().max(120).nullable().optional(),
    image_url: z.string().trim().max(500).nullable().optional(),
    category_id: z.string().uuid().optional(),
    status: z.enum(["draft", "pending", "published", "rejected"]).optional(),
    is_featured: z.boolean().optional(),
    deadline: isoDateNullable,
    event_date: isoDateNullable,
    location: z.string().trim().max(160).nullable().optional(),
    organizer: z.string().trim().max(160).nullable().optional(),
    tags: z.array(z.string().trim().min(1).max(32)).max(8).optional(),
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
    const parsed = updateOpportunitySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload." },
        { status: 400 }
      );
    }

    const updates: Record<string, unknown> = { ...parsed.data };

    if ("source_url" in parsed.data) {
      if (parsed.data.source_url) {
        const safe = getSafeExternalUrl(parsed.data.source_url);
        if (!safe) {
          return NextResponse.json(
            { error: "source_url must be a valid http:// or https:// URL." },
            { status: 400 }
          );
        }
        updates.source_url = normalizeUrl(safe);
      } else {
        updates.source_url = null;
      }
    }

    if ("image_url" in parsed.data) {
      if (parsed.data.image_url) {
        const safe = getSafeExternalUrl(parsed.data.image_url);
        if (!safe) {
          return NextResponse.json(
            { error: "image_url must be a valid http:// or https:// URL." },
            { status: 400 }
          );
        }
        updates.image_url = safe;
      } else {
        updates.image_url = null;
      }
    }

    const supabase = await createClient();

    let wasAlreadyPublished = false;
    if (parsed.data.status === "published") {
      const { data: current } = await supabase
        .from("opportunities")
        .select("published_at, status")
        .eq("id", id)
        .maybeSingle();

      if (!current) {
        return NextResponse.json({ error: "Opportunity not found." }, { status: 404 });
      }
      wasAlreadyPublished = current.status === "published";
      if (!current.published_at) {
        updates.published_at = new Date().toISOString();
      }
    }

    const { data, error } = await supabase
      .from("opportunities")
      .update(updates)
      .eq("id", id)
      .select("*, categories(id, name, slug, color, icon)")
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (!data) {
      return NextResponse.json({ error: "Opportunity not found." }, { status: 404 });
    }

    if (parsed.data.status === "published" && !wasAlreadyPublished) {
      try {
        const adminSupabase = createAdminClient();
        if (adminSupabase) {
          await sendNewOpportunityAlerts({
            supabase: adminSupabase,
            opportunity: data as Opportunity,
          });
        }
      } catch (alertErr) {
        console.error("New opportunity alert dispatch error:", alertErr);
      }
    }

    return NextResponse.json({ item: data });
  } catch (error) {
    console.error("PATCH /api/opportunities/[id] error:", error);
    return NextResponse.json({ error: "Unexpected server error." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const staff = await getStaffSession();
    if (!staff) {
      return NextResponse.json({ error: "Forbidden. Tech, Admin, or Dev role required." }, { status: 403 });
    }

    const { id } = await params;
    const idCheck = uuidSchema.safeParse(id);
    if (!idCheck.success) {
      return NextResponse.json({ error: idCheck.error.issues[0].message }, { status: 400 });
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("opportunities")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (!data) {
      return NextResponse.json({ error: "Opportunity not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true, id: data.id });
  } catch (error) {
    console.error("DELETE /api/opportunities/[id] error:", error);
    return NextResponse.json({ error: "Unexpected server error." }, { status: 500 });
  }
}
