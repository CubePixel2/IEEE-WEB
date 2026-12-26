import { NextResponse } from "next/server";
import { getStaffSession, verifyCronSecret } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const isCron = verifyCronSecret(request);
  const staff = isCron ? null : await getStaffSession();

  if (!isCron && !staff) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const supabase = isCron ? createAdminClient() : await createClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY required for cron status check." },
      { status: 503 }
    );
  }

  const [
    sourcesRes,
    pendingRes,
    publishedRes,
    latestRunRes,
    recentQueueRes,
  ] = await Promise.all([
    supabase
      .from("data_sources")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true),
    supabase
      .from("verification_queue")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
    supabase
      .from("opportunities")
      .select("id", { count: "exact", head: true })
      .eq("status", "published"),
    supabase
      .from("pipeline_runs")
      .select("*")
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("verification_queue")
      .select("id, title, status, is_duplicate, created_at")
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  return NextResponse.json({
    timestamp: new Date().toISOString(),
    activeSources: sourcesRes.count ?? 0,
    pendingQueue: pendingRes.count ?? 0,
    publishedCount: publishedRes.count ?? 0,
    latestRun: latestRunRes.data ?? null,
    recentQueue: recentQueueRes.data ?? [],
  });
}
