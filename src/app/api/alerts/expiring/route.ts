import { NextResponse } from "next/server";
import { getStaffSession, verifyCronSecret } from "@/lib/auth";
import { hasMinRole } from "@/lib/rbac";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { sendExpiringBookmarkAlerts } from "@/lib/newsletter/alerts";

export async function GET() {
  const staff = await getStaffSession();
  if (!staff || !hasMinRole(staff.profile.role, "admin")) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("email_alert_logs")
    .select("*")
    .order("sent_at", { ascending: false })
    .limit(50);

  if (error) {
    console.error("GET /api/alerts/expiring error:", error.message);
    return NextResponse.json(
      { error: "Unable to load email alert logs." },
      { status: 500 }
    );
  }

  return NextResponse.json({ logs: data ?? [] });
}

export async function POST(request: Request) {
  try {
    const isCron = verifyCronSecret(request);
    const staff = isCron ? null : await getStaffSession();

    if (!isCron && (!staff || !hasMinRole(staff.profile.role, "admin"))) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const adminSupabase = createAdminClient();
    if (!adminSupabase) {
      return NextResponse.json(
        { error: "Server email alert credentials are not configured." },
        { status: 503 }
      );
    }

    const summary = await sendExpiringBookmarkAlerts({
      supabase: adminSupabase,
    });

    return NextResponse.json(summary, { status: summary.ok ? 200 : 500 });
  } catch (error) {
    console.error("POST /api/alerts/expiring error:", error);
    return NextResponse.json(
      { error: "Unexpected server error." },
      { status: 500 }
    );
  }
}
