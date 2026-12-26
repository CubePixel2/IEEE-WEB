import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const uuidSchema = z.string().uuid("Invalid subscriber ID.");

const updateSubscriberSchema = z
  .object({
    is_active: z.boolean().optional(),
    full_name: z.string().trim().max(120).optional(),
    college: z.string().trim().max(180).optional(),
    whatsapp_number: z.string().trim().max(24).nullable().optional(),
    whatsapp_opt_in: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update.",
  });

export async function PATCH(
  request: Request,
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

    const body = await request.json().catch(() => null);
    const parsed = updateSubscriberSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid subscriber update payload." },
        { status: 400 }
      );
    }

    const updates: Record<string, unknown> = { ...parsed.data };
    if (parsed.data.is_active === false) {
      updates.unsubscribed_at = new Date().toISOString();
    } else if (parsed.data.is_active === true) {
      updates.unsubscribed_at = null;
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("subscribers")
      .update(updates)
      .eq("id", id)
      .select("id, email, full_name, college, is_active, whatsapp_number, whatsapp_opt_in, subscribed_at, unsubscribed_at")
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (!data) {
      return NextResponse.json({ error: "Subscriber not found." }, { status: 404 });
    }

    return NextResponse.json({ item: data });
  } catch (error) {
    console.error("PATCH /api/subscribers/[id] error:", error);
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
      .from("subscribers")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (!data) {
      return NextResponse.json({ error: "Subscriber not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true, id: data.id });
  } catch (error) {
    console.error("DELETE /api/subscribers/[id] error:", error);
    return NextResponse.json({ error: "Unexpected server error." }, { status: 500 });
  }
}
