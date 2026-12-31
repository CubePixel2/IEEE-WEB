import { NextResponse } from "next/server";
import { z } from "zod";
import { getStaffSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendNewOpportunityAlerts } from "@/lib/newsletter/alerts";
import { simpleHash, slugify } from "@/lib/utils";
import type { Opportunity, VerificationQueueItem } from "@/types/database";

const uuidSchema = z.string().uuid("Invalid verification queue ID.");

const isoDateNullable = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Dates must use YYYY-MM-DD format.")
  .nullable()
  .optional();

const approvePayloadSchema = z
  .object({
    title: z.string().trim().min(3).max(220).optional(),
    edited_summary: z.string().trim().min(5).max(1200).optional(),
    category_id: z.string().uuid().optional(),
    deadline: isoDateNullable,
    event_date: isoDateNullable,
    location: z.string().trim().max(160).nullable().optional(),
    organizer: z.string().trim().max(160).nullable().optional(),
    tags: z.array(z.string().trim().min(1).max(32)).max(8).optional(),
    is_featured: z.boolean().optional(),
    reviewer_notes: z.string().trim().max(1000).nullable().optional(),
  })
  .optional()
  .default({});

export async function POST(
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

    const rawBody = await request.json().catch(() => ({}));
    const parsed = approvePayloadSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid approval payload." },
        { status: 400 }
      );
    }

    const overrides = parsed.data;
    const supabase = await createClient();

    const { data: queueData, error: fetchError } = await supabase
      .from("verification_queue")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (fetchError) {
      return NextResponse.json({ error: fetchError.message }, { status: 500 });
    }
    if (!queueData) {
      return NextResponse.json({ error: "Queue item not found." }, { status: 404 });
    }

    const item = queueData as VerificationQueueItem;
    if (item.status !== "pending") {
      return NextResponse.json(
        { error: `Queue item has already been ${item.status}.` },
        { status: 409 }
      );
    }

    const resolvedCategoryId = overrides.category_id ?? item.suggested_category_id;
    if (!resolvedCategoryId) {
      return NextResponse.json(
        { error: "A valid category_id is required to publish this item." },
        { status: 400 }
      );
    }

    const resolvedTitle = overrides.title ?? item.title;
    const resolvedSummary =
      overrides.edited_summary?.trim() ||
      item.edited_summary?.trim() ||
      item.ai_summary?.trim() ||
      resolvedTitle;

    const baseSlug = slugify(resolvedTitle) || "opportunity";
    const { data: existingSlug } = await supabase
      .from("opportunities")
      .select("id")
      .eq("slug", baseSlug)
      .maybeSingle();

    const uniqueSlug = existingSlug
      ? `${baseSlug.slice(0, 72)}-${Date.now().toString(36)}`
      : baseSlug;

    const now = new Date().toISOString();

    const { data: opportunity, error: insertError } = await supabase
      .from("opportunities")
      .insert({
        title: resolvedTitle,
        slug: uniqueSlug,
        summary: resolvedSummary,
        full_content: item.raw_content || resolvedSummary,
        source_url: item.source_url,
        source_name: item.source_name,
        category_id: resolvedCategoryId,
        status: "published",
        is_featured: overrides.is_featured ?? false,
        deadline: overrides.deadline !== undefined ? overrides.deadline : item.deadline,
        event_date: overrides.event_date !== undefined ? overrides.event_date : item.event_date,
        location: overrides.location !== undefined ? overrides.location : item.location,
        organizer: overrides.organizer !== undefined ? overrides.organizer : item.organizer,
        tags: overrides.tags ?? item.ai_tags ?? [],
        content_hash:
          item.content_hash ||
          simpleHash(`${resolvedTitle} ${item.source_url} ${item.raw_content.slice(0, 4000)}`),
        published_at: now,
        created_by: staff.userId,
      })
      .select("*, categories(id, name, slug, color, icon)")
      .single();

    if (insertError) {
      return NextResponse.json(
        { error: `Failed to publish opportunity: ${insertError.message}` },
        { status: 400 }
      );
    }

    const { data: updatedQueue, error: updateError } = await supabase
      .from("verification_queue")
      .update({
        status: "approved",
        opportunity_id: opportunity.id,
        edited_summary: overrides.edited_summary ?? item.edited_summary,
        reviewer_notes: overrides.reviewer_notes ?? item.reviewer_notes,
        reviewed_by: staff.userId,
        reviewed_at: now,
      })
      .eq("id", id)
      .select("*")
      .single();

    if (updateError) {
      // Roll back the inserted opportunity if linking the queue row fails
      await supabase.from("opportunities").delete().eq("id", opportunity.id);
      return NextResponse.json(
        { error: `Failed to update queue item: ${updateError.message}` },
        { status: 500 }
      );
    }

    // Best-effort email alert dispatch to opted-in users (never blocks approval).
    try {
      const adminSupabase = createAdminClient();
      if (adminSupabase) {
        await sendNewOpportunityAlerts({
          supabase: adminSupabase,
          opportunity: opportunity as Opportunity,
        });
      }
    } catch (alertErr) {
      console.error("New opportunity alert dispatch error:", alertErr);
    }

    return NextResponse.json({
      ok: true,
      queueItem: updatedQueue,
      opportunity,
    });
  } catch (error) {
    console.error("POST /api/verification/[id]/approve error:", error);
    return NextResponse.json({ error: "Unexpected server error." }, { status: 500 });
  }
}
