import { NextResponse } from "next/server";
import { z } from "zod";
import { getStaffSession } from "@/lib/auth";
import { hasMinRole } from "@/lib/rbac";
import { createClient } from "@/lib/supabase/server";

const uuidSchema = z.string().uuid("Invalid story ID.");

const updateStorySchema = z
  .object({
    student_name: z.string().trim().min(2).max(120).optional(),
    college: z.string().trim().min(2).max(160).optional(),
    achievement: z.string().trim().max(80).optional(),
    quote: z.string().trim().min(10).max(400).optional(),
    is_featured: z.boolean().optional(),
    is_published: z.boolean().optional(),
    display_order: z.coerce.number().int().min(0).max(999).optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: "No fields provided." });

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const staff = await getStaffSession();
  if (!staff || !hasMinRole(staff.profile.role, "admin")) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const { id } = await params;
  const idCheck = uuidSchema.safeParse(id);
  if (!idCheck.success) {
    return NextResponse.json({ error: idCheck.error.issues[0].message }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const parsed = updateStorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update payload." },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("success_stories")
    .update({ ...parsed.data, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  if (!data) {
    return NextResponse.json({ error: "Story not found." }, { status: 404 });
  }
  return NextResponse.json({ item: data });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const staff = await getStaffSession();
  if (!staff || !hasMinRole(staff.profile.role, "admin")) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const { id } = await params;
  const idCheck = uuidSchema.safeParse(id);
  if (!idCheck.success) {
    return NextResponse.json({ error: idCheck.error.issues[0].message }, { status: 400 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("success_stories")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  if (!data) {
    return NextResponse.json({ error: "Story not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true, id: data.id });
}
