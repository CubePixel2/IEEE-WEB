import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUserSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const updateProfileSchema = z.object({
  full_name: z.string().trim().min(1).max(120).optional(),
  college: z.string().trim().max(160).optional(),
  ieee_member_id: z.string().trim().max(60).optional(),
  execom_position: z.string().trim().max(120).optional(),
  email_alerts_enabled: z.boolean().optional(),
  email_alert_expiring_enabled: z.boolean().optional(),
  email_alert_categories: z.array(z.string().uuid()).max(20).optional(),
});

export async function GET() {
  const session = await getCurrentUserSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  return NextResponse.json({ profile: session.profile });
}

export async function PATCH(request: Request) {
  const session = await getCurrentUserSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid profile update." },
      { status: 400 }
    );
  }

  // Strictly disallow role or subscription escalation via self-update
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("users")
    .update(parsed.data)
    .eq("id", session.userId)
    .select("*")
    .single();

  if (error) {
    console.error("PATCH /api/profile DB error:", error.message);
    return NextResponse.json({ error: "Unable to update profile." }, { status: 400 });
  }

  return NextResponse.json({ profile: data });
}
