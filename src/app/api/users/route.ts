import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { canManageRole, ROLE_ORDER } from "@/lib/rbac";
import type { UserRole } from "@/types/database";

const updateUserSchema = z.object({
  role: z.enum(ROLE_ORDER).optional(),
  subscription_status: z.enum(["none", "active", "expired", "pending"]).optional(),
  subscription_expires_at: z.string().nullable().optional(),
  college: z.string().trim().max(160).optional(),
  execom_position: z.string().trim().max(120).optional(),
  execom_verified: z.boolean().optional(),
  role_reviewed: z.boolean().optional(),
  full_name: z.string().trim().max(120).optional(),
});

export async function GET(request: Request) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Admin or Dev access required." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const pendingReviewOnly = searchParams.get("pending_review") === "true";

  const supabase = await createClient();
  let query = supabase
    .from("users")
    .select("id, email, full_name, role, college, subscription_status, subscription_expires_at, ieee_member_id, execom_position, execom_verified, role_reviewed, created_at, updated_at")
    .order("created_at", { ascending: false });

  if (pendingReviewOnly) {
    query = query.eq("role_reviewed", false);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ items: data ?? [] });
}

export async function PATCH(request: Request) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Admin or Dev access required." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const userId = body?.id;
  if (typeof userId !== "string" || !userId) {
    return NextResponse.json({ error: "Valid user id is required." }, { status: 400 });
  }

  const parsed = updateUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update payload." },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data: targetUser } = await supabase
    .from("users")
    .select("id, role")
    .eq("id", userId)
    .maybeSingle();

  if (!targetUser) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  if (!canManageRole(admin.profile.role, targetUser.role as UserRole)) {
    return NextResponse.json(
      { error: "You cannot modify a user with a higher role than yours." },
      { status: 403 }
    );
  }

  if (parsed.data.role && !canManageRole(admin.profile.role, parsed.data.role)) {
    return NextResponse.json(
      { error: "Only Dev users can assign roles above Admin." },
      { status: 403 }
    );
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.role !== undefined) updateData.role = parsed.data.role;
  if (parsed.data.subscription_status !== undefined) updateData.subscription_status = parsed.data.subscription_status;
  if (parsed.data.subscription_expires_at !== undefined) updateData.subscription_expires_at = parsed.data.subscription_expires_at;
  if (parsed.data.college !== undefined) updateData.college = parsed.data.college;
  if (parsed.data.execom_position !== undefined) updateData.execom_position = parsed.data.execom_position;
  if (parsed.data.execom_verified !== undefined) updateData.execom_verified = parsed.data.execom_verified;
  if (parsed.data.role_reviewed !== undefined) updateData.role_reviewed = parsed.data.role_reviewed;
  if (parsed.data.full_name !== undefined) updateData.full_name = parsed.data.full_name;

  const { data, error } = await supabase
    .from("users")
    .update(updateData)
    .eq("id", userId)
    .select("id, email, full_name, role, college, subscription_status, subscription_expires_at, ieee_member_id, execom_position, execom_verified, role_reviewed, created_at, updated_at")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ item: data });
}
