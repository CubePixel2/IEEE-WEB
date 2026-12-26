import { NextResponse } from "next/server";
import { z } from "zod";
import { getStaffSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const uuidSchema = z.string().uuid("Invalid verification queue ID.");

const rejectPayloadSchema = z
  .object({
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
    const parsed = rejectPayloadSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid rejection payload." },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const { data: existing, error: fetchError } = await supabase
      .from("verification_queue")
      .select("id, status")
      .eq("id", id)
      .maybeSingle();

    if (fetchError) {
      return NextResponse.json({ error: fetchError.message }, { status: 500 });
    }
    if (!existing) {
      return NextResponse.json({ error: "Queue item not found." }, { status: 404 });
    }
    if (existing.status !== "pending") {
      return NextResponse.json(
        { error: `Queue item has already been ${existing.status}.` },
        { status: 409 }
      );
    }

    const { data: updated, error: updateError } = await supabase
      .from("verification_queue")
      .update({
        status: "rejected",
        reviewer_notes: parsed.data.reviewer_notes ?? null,
        reviewed_by: staff.userId,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("*")
      .single();

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 400 });
    }

    return NextResponse.json({ ok: true, queueItem: updated });
  } catch (error) {
    console.error("POST /api/verification/[id]/reject error:", error);
    return NextResponse.json({ error: "Unexpected server error." }, { status: 500 });
  }
}
