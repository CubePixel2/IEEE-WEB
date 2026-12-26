import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUserSession, getStaffSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getRoleLevel, ROLE_ORDER } from "@/lib/rbac";
import { getSafeExternalUrl } from "@/lib/utils";

const createAnnouncementSchema = z.object({
  title: z.string().trim().min(3).max(160),
  body: z.string().trim().min(10).max(2000),
  min_role: z.enum(ROLE_ORDER),
  tag: z.string().trim().min(1).max(32).default("Notice"),
  is_pinned: z.boolean().optional().default(false),
  action_url: z.string().trim().max(400).nullable().optional(),
  action_label: z.string().trim().max(40).nullable().optional(),
});

export async function GET() {
  const session = await getCurrentUserSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("role_announcements")
    .select("*")
    .order("is_pinned", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ items: data ?? [] });
}

export async function POST(request: Request) {
  const staff = await getStaffSession();
  if (!staff) {
    return NextResponse.json({ error: "Tech, Admin, or Dev role required." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = createAnnouncementSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid announcement payload." },
      { status: 400 }
    );
  }

  if (getRoleLevel(parsed.data.min_role) > getRoleLevel(staff.profile.role)) {
    return NextResponse.json(
      { error: "You cannot target a role tier higher than your own." },
      { status: 403 }
    );
  }

  const rawUrl = parsed.data.action_url?.trim();
  let safeUrl: string | null = null;
  if (rawUrl) {
    safeUrl = rawUrl.startsWith("/") ? rawUrl : getSafeExternalUrl(rawUrl);
    if (!safeUrl) {
      return NextResponse.json({ error: "action_url must be relative or http(s)." }, { status: 400 });
    }
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("role_announcements")
    .insert({
      title: parsed.data.title,
      body: parsed.data.body,
      min_role: parsed.data.min_role,
      tag: parsed.data.tag,
      is_pinned: parsed.data.is_pinned,
      action_url: safeUrl,
      action_label: parsed.data.action_label || null,
      created_by: staff.userId,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ item: data }, { status: 201 });
}
