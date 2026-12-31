import { NextResponse } from "next/server";
import { z } from "zod";
import { getStaffSession } from "@/lib/auth";
import { hasMinRole } from "@/lib/rbac";
import { createClient } from "@/lib/supabase/server";

const createStorySchema = z.object({
  student_name: z.string().trim().min(2, "Student name is required.").max(120),
  college: z.string().trim().min(2, "College name is required.").max(160),
  achievement: z.string().trim().max(80).optional().default(""),
  quote: z.string().trim().min(10, "Quote must be at least 10 characters.").max(400),
  is_featured: z.boolean().optional().default(false),
  is_published: z.boolean().optional().default(true),
  display_order: z.coerce.number().int().min(0).max(999).optional().default(0),
});

export async function GET() {
  const staff = await getStaffSession();
  if (!staff || !hasMinRole(staff.profile.role, "admin")) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("success_stories")
    .select("*")
    .order("is_featured", { ascending: false })
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: "Unable to load success stories." }, { status: 500 });
  }
  return NextResponse.json({ items: data ?? [] });
}

export async function POST(request: Request) {
  const staff = await getStaffSession();
  if (!staff || !hasMinRole(staff.profile.role, "admin")) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = createStorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid story payload." },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("success_stories")
    .insert({
      ...parsed.data,
      created_by: staff.userId,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ item: data }, { status: 201 });
}
