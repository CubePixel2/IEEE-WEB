import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { checkContentAccess } from "@/lib/subscription";
import type { Opportunity } from "@/types/database";

export const dynamic = "force-dynamic";

const bookmarkBodySchema = z.object({
  opportunityId: z.string().uuid("Valid opportunity id is required."),
});

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ authenticated: false, ids: [], items: [] });
  }

  const { searchParams } = new URL(request.url);
  const idsOnly = searchParams.get("ids") === "true";

  if (idsOnly) {
    const { data, error } = await supabase
      .from("bookmarks")
      .select("opportunity_id")
      .eq("user_id", user.id);

    if (error) {
      console.error("GET /api/bookmarks?ids=true error:", error.message);
      return NextResponse.json({ error: "Unable to load bookmarks." }, { status: 500 });
    }

    return NextResponse.json({
      authenticated: true,
      ids: (data ?? []).map((row) => row.opportunity_id as string),
    });
  }

  const { data, error } = await supabase
    .from("bookmarks")
    .select(
      "opportunity_id, created_at, opportunities(*, categories(id, name, slug, color, icon))"
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("GET /api/bookmarks error:", error.message);
    return NextResponse.json({ error: "Unable to load saved opportunities." }, { status: 500 });
  }

  const access = await checkContentAccess();
  const items: Opportunity[] = [];

  for (const row of data ?? []) {
    const opp = row.opportunities as unknown as Opportunity | null;
    if (!opp || opp.status !== "published") continue;
    items.push(
      access.canViewFull
        ? opp
        : {
            ...opp,
            full_content: "",
            source_url: null,
          }
    );
  }

  return NextResponse.json({
    authenticated: true,
    ids: items.map((i) => i.id),
    items,
  });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Please sign in to save opportunities." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = bookmarkBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid opportunity id." },
      { status: 400 }
    );
  }

  const { error } = await supabase.from("bookmarks").upsert(
    {
      user_id: user.id,
      opportunity_id: parsed.data.opportunityId,
    },
    { onConflict: "user_id,opportunity_id", ignoreDuplicates: true }
  );

  if (error) {
    console.error("POST /api/bookmarks error:", error.message);
    return NextResponse.json({ error: "Could not save bookmark." }, { status: 400 });
  }

  return NextResponse.json({ ok: true, saved: true }, { status: 201 });
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const queryId = searchParams.get("opportunityId");
  const body = queryId ? { opportunityId: queryId } : await request.json().catch(() => null);
  const parsed = bookmarkBodySchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid opportunity id." },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from("bookmarks")
    .delete()
    .eq("user_id", user.id)
    .eq("opportunity_id", parsed.data.opportunityId);

  if (error) {
    console.error("DELETE /api/bookmarks error:", error.message);
    return NextResponse.json({ error: "Could not remove bookmark." }, { status: 400 });
  }

  return NextResponse.json({ ok: true, saved: false });
}
