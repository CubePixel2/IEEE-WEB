import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUserSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { hasMinRole } from "@/lib/rbac";
import {
  ROLE_ASSISTANT_PRESETS,
  type AssistantRoleScope,
} from "@/lib/instinct/config";
import { getInstinctSettings } from "@/lib/instinct/settings";

const chatSchema = z.object({
  message: z.string().trim().min(1, "Enter a message.").max(2000),
  agent: z.string().trim().max(80).optional(),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(3000),
      })
    )
    .max(12)
    .optional()
    .default([]),
});

interface OpportunitySnippet {
  title: string;
  slug: string;
  summary: string;
  deadline: string | null;
  event_date: string | null;
  location: string | null;
  organizer: string | null;
  categories?: { name?: string; slug?: string } | null;
}

interface AnnouncementSnippet {
  title: string;
  body: string;
  min_role: string;
  tag: string;
}

function buildSmartLocalReply(input: {
  question: string;
  scope: AssistantRoleScope;
  opportunities: OpportunitySnippet[];
  announcements: AnnouncementSnippet[];
  stats: {
    publishedCount: number;
    pendingQueue?: number;
    subscribers?: number;
    users?: number;
    sources?: number;
  };
  siteKeyStatus: string;
}): string {
  const q = input.question.toLowerCase();
  const lines: string[] = [];

  // Role/Draft helpers for tech/admin/dev
  if (
    hasMinRole(input.scope === "public" ? null : input.scope, "tech") &&
    (q.includes("draft") || q.includes("format") || q.includes("summary") || q.includes("tags") || q.includes("outline"))
  ) {
    lines.push("Here is a ready-to-paste template for the **Tech Content Studio** (`/portal/tech`):");
    lines.push("");
    lines.push("**Title:** [Event / Scholarship / Role Name] — Kerala 2026");
    lines.push("**Summary:** Crisp 2-sentence overview stating who can apply, key benefit/prize, and the deadline.");
    lines.push("**Suggested Markdown Content:**");
    lines.push("- **Overview:** Brief background & why it matters to Kerala students.");
    lines.push("- **Eligibility:** Branch, year, or IEEE/PES membership criteria.");
    lines.push("- **Key Dates:** Registration deadline and event schedule.");
    lines.push("- **How to Apply:** Official verified link.");
    lines.push("");
    lines.push("**Recommended Tags:** `IEEE Kerala`, `Deadline Soon`, `Students`");
    if (input.scope === "admin" || input.scope === "dev") {
      lines.push(
        `\n*Live context:* ${input.stats.publishedCount} published items, ${input.stats.pendingQueue ?? 0} pending in the verification queue.`
      );
    }
    return lines.join("\n");
  }

  // Admin / Dev live stats
  if (
    (input.scope === "admin" || input.scope === "dev") &&
    (q.includes("stat") || q.includes("count") || q.includes("summary") || q.includes("database") || q.includes("status") || q.includes("config") || q.includes("instinct"))
  ) {
    lines.push(`**Live Hub Snapshot (${input.scope.toUpperCase()} Scope):**`);
    lines.push(`- Published Opportunities: **${input.stats.publishedCount}**`);
    lines.push(`- Pending Verification Queue: **${input.stats.pendingQueue ?? 0}**`);
    lines.push(`- Active Data Sources: **${input.stats.sources ?? 0}**`);
    lines.push(`- Newsletter Subscribers: **${input.stats.subscribers ?? 0}**`);
    lines.push(`- Registered Portal Users: **${input.stats.users ?? 0}**`);
    lines.push(`- Instinct Key Status: **${input.siteKeyStatus}**`);
    lines.push("");
    lines.push("Quick links: `/admin/users` (roles & subscriptions), `/admin/verification` (queue), `/admin/settings/ai` (Instinct key).");
    return lines.join("\n");
  }

  // RBAC / MEA College details restricted strictly to admin & dev
  if (
    (input.scope === "admin" || input.scope === "dev") &&
    (q.includes("mea") || q.includes("waiver") || q.includes("rbac") || q.includes("role") || q.includes("matrix") || q.includes("permission"))
  ) {
    lines.push("**IEEE Kerala Hub — 6-Tier Role Hierarchy:**");
    lines.push("1. `ieee_member` — Paid subscription required (view only)");
    lines.push("2. `ieee_pes_member` — **Free** (no subscription, view only)");
    lines.push("3. `ieee_execom` — Paid (**FREE only if college is `MEA ENGINEERING COLLEGE` AND admin-verified**)");
    lines.push("4. `tech` — Content Management Studio (`/portal/tech`: create/edit/delete posts)");
    lines.push("5. `admin` — Full management (`/admin`, users, subscriptions, pipeline)");
    lines.push("6. `dev` — Full system control (`/dev`)");
    return lines.join("\n");
  }

  // Internal announcements check
  if (
    (q.includes("announcement") || q.includes("notice") || q.includes("internal") || q.includes("execom") || q.includes("checklist")) &&
    input.announcements.length > 0
  ) {
    lines.push(`**Notices visible to your role (${ROLE_ASSISTANT_PRESETS[input.scope].badgeLabel}):**`);
    input.announcements.slice(0, 4).forEach((a) => {
      lines.push(`- **${a.title}** (${a.min_role}): ${a.body}`);
    });
    return lines.join("\n");
  }

  // Filter matching opportunities
  const keywords = q
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !["the", "and", "for", "are", "what", "show", "find", "any", "with", "that", "how", "can", "about", "right", "now"].includes(w));

  const scored = input.opportunities
    .map((o) => {
      const hay = `${o.title} ${o.summary} ${o.categories?.name ?? ""} ${o.location ?? ""} ${o.organizer ?? ""}`.toLowerCase();
      let score = 0;
      keywords.forEach((k) => {
        if (hay.includes(k)) score += 1;
      });
      if (q.includes("scholarship") && o.categories?.slug === "scholarships") score += 3;
      if ((q.includes("event") || q.includes("hack") || q.includes("fest") || q.includes("workshop")) && o.categories?.slug === "tech-events-fests-workshops") score += 3;
      if ((q.includes("pes") || q.includes("ieee") || q.includes("update")) && o.categories?.slug === "ieee-pes-updates") score += 3;
      if ((q.includes("job") || q.includes("intern")) && o.categories?.slug === "jobs-internships") score += 3;
      if ((q.includes("tech") || q.includes("grid") || q.includes("news") || q.includes("ai")) && o.categories?.slug === "emerging-tech-news") score += 3;
      return { o, score };
    })
    .sort((a, b) => b.score - a.score);

  const matches = scored.filter((s) => s.score > 0).slice(0, 4);
  const picked = matches.length > 0 ? matches.map((m) => m.o) : input.opportunities.slice(0, 4);

  if (picked.length > 0) {
    lines.push(
      matches.length > 0
        ? "Here are the best verified matches from **IEEE Kerala Hub**:"
        : "Here are the latest verified opportunities on **IEEE Kerala Hub**:"
    );
    lines.push("");
    picked.forEach((item) => {
      const meta = [
        item.categories?.name,
        item.deadline ? `Deadline: ${item.deadline}` : null,
        item.location,
      ]
        .filter(Boolean)
        .join(" · ");
      lines.push(`- **${item.title}**${meta ? ` (${meta})` : ""}\n  ${item.summary}\n  Link: /opportunities/${item.slug}`);
    });
  } else {
    lines.push("No published opportunities matched yet. Visit `/opportunities` or subscribe to the weekly Monday digest at `/newsletter`.");
  }

  if (input.scope !== "public" && input.announcements.length > 0 && q.includes("pending") === false) {
    lines.push("");
    lines.push(`*Your role (${ROLE_ASSISTANT_PRESETS[input.scope].badgeLabel}) also has ${input.announcements.length} internal announcement(s) available.*`);
  }

  if (typeof input.stats.pendingQueue === "number" && q.includes("pending")) {
    lines.push("");
    lines.push(`**Verification Queue:** ${input.stats.pendingQueue} item(s) currently waiting for human review at \`/admin/verification\`.`);
  }

  return lines.join("\n");
}

async function tryGeminiReply(params: {
  message: string;
  systemContext: string;
  history: { role: "user" | "assistant"; content: string }[];
}): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

  try {
    const contents = [
      ...params.history.slice(-8).map((h) => ({
        role: h.role === "assistant" ? "model" : "user",
        parts: [{ text: h.content }],
      })),
      { role: "user", parts: [{ text: params.message }] },
    ];

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: params.systemContext }],
          },
          contents,
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 700,
          },
        }),
      }
    );

    if (!res.ok) return null;
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    return typeof text === "string" && text.trim() ? text.trim() : null;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = chatSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid chat request." },
        { status: 400 }
      );
    }

    // Determine REAL server-verified role (never trust client-sent role!)
    const [session, settings] = await Promise.all([
      getCurrentUserSession(),
      getInstinctSettings(),
    ]);

    const scope: AssistantRoleScope = session?.profile.role ?? "public";
    const preset = ROLE_ASSISTANT_PRESETS[scope];
    const supabase = await createClient();

    // Always fetch published public opportunities
    const { data: oppsData } = await supabase
      .from("opportunities")
      .select("title, slug, summary, deadline, event_date, location, organizer, categories(name, slug)")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(18);

    const opportunities = (oppsData ?? []) as unknown as OpportunitySnippet[];

    // Role-gated announcements (enforced by Supabase RLS!)
    let announcements: AnnouncementSnippet[] = [];
    if (session) {
      const { data: annData } = await supabase
        .from("role_announcements")
        .select("title, body, min_role, tag")
        .order("is_pinned", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(8);
      announcements = (annData ?? []) as AnnouncementSnippet[];
    }

    // Stats scoped strictly by role
    const stats: {
      publishedCount: number;
      pendingQueue?: number;
      subscribers?: number;
      users?: number;
      sources?: number;
    } = {
      publishedCount: opportunities.length,
    };

    if (session && hasMinRole(session.profile.role, "tech")) {
      const { count: qCount } = await supabase
        .from("verification_queue")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending");
      stats.pendingQueue = qCount ?? 0;
    }

    if (session && hasMinRole(session.profile.role, "admin")) {
      const [{ count: subCount }, { count: usrCount }, { count: srcCount }] =
        await Promise.all([
          supabase.from("subscribers").select("id", { count: "exact", head: true }),
          supabase.from("users").select("id", { count: "exact", head: true }),
          supabase.from("data_sources").select("id", { count: "exact", head: true }),
        ]);
      stats.subscribers = subCount ?? 0;
      stats.users = usrCount ?? 0;
      stats.sources = srcCount ?? 0;
    }

    const systemContext = [
      "You are the IEEE Kerala Hub AI Assistant (integrated via Instinct AI adapter).",
      "Be concise, accurate, friendly, and helpful to Kerala engineering students.",
      "Do NOT invent URLs or fake deadlines. Strictly stay within the user's permission scope below.",
      preset.systemHint,
      `Live Stats: ${JSON.stringify(stats)}`,
      `Published Opportunities (${opportunities.length}): ${JSON.stringify(
        opportunities.slice(0, 12).map((o) => ({
          title: o.title,
          category: o.categories?.name,
          deadline: o.deadline,
          location: o.location,
          url: `/opportunities/${o.slug}`,
          summary: o.summary,
        }))
      )}`,
      announcements.length > 0
        ? `Role-Authorized Announcements: ${JSON.stringify(announcements)}`
        : "Role-Authorized Announcements: none (public visitor).",
    ].join("\n\n");

    const geminiAnswer = await tryGeminiReply({
      message: parsed.data.message,
      systemContext,
      history: parsed.data.history,
    });

    const isPlaceholderKey =
      !settings.publishableKey || settings.publishableKey.includes("YOUR_KEY");
    const reply =
      geminiAnswer ??
      buildSmartLocalReply({
        question: parsed.data.message,
        scope,
        opportunities,
        announcements,
        stats,
        siteKeyStatus: isPlaceholderKey
          ? "Placeholder (ist_pk_YOUR_KEY_HERE)"
          : "Live Key Configured",
      });

    const isAdmin =
      session && (session.profile.role === "admin" || session.profile.role === "dev");

    if (isAdmin) {
      return NextResponse.json({
        reply,
        provider: geminiAnswer ? "gemini-live" : "hub-local-adapter",
        roleScope: scope,
        agent: parsed.data.agent ?? settings.roleAgents[scope] ?? settings.defaultAgent,
      });
    }

    // Never leak internal provider, model, agent slug, or role scope to public/member users
    return NextResponse.json({ reply });
  } catch (error) {
    console.error("POST /api/ai/chat error:", error);
    return NextResponse.json({ error: "Assistant request failed." }, { status: 500 });
  }
}
