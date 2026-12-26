import { NextResponse } from "next/server";
import { z } from "zod";
import { getStaffSession, verifyCronSecret } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { runCollectionPipeline } from "@/lib/pipeline/runner";
import { getSafeExternalUrl } from "@/lib/utils";

const runPipelineSchema = z
  .object({
    trigger: z.enum(["manual", "cron", "single_url"]).optional(),
    sourceId: z.string().uuid("Invalid sourceId.").optional(),
    singleUrl: z.string().trim().url("Invalid singleUrl.").max(500).optional(),
  })
  .optional()
  .default({});

export async function POST(request: Request) {
  try {
    const isCron = verifyCronSecret(request);
    const staff = isCron ? null : await getStaffSession();

    if (!isCron && !staff) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const rawBody = await request.json().catch(() => ({}));
    const parsed = runPipelineSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid pipeline request." },
        { status: 400 }
      );
    }

    if (parsed.data.singleUrl && !getSafeExternalUrl(parsed.data.singleUrl)) {
      return NextResponse.json(
        { error: "singleUrl must use http:// or https:// protocol." },
        { status: 400 }
      );
    }

    const supabase = isCron ? createAdminClient() : await createClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "SUPABASE_SERVICE_ROLE_KEY is required for cron pipeline execution." },
        { status: 503 }
      );
    }

    const triggerType: "manual" | "cron" | "single_url" = parsed.data.singleUrl
      ? "single_url"
      : isCron
        ? "cron"
        : parsed.data.trigger ?? "manual";

    const result = await runCollectionPipeline({
      supabase,
      triggerType,
      sourceId: parsed.data.sourceId,
      singleUrl: parsed.data.singleUrl,
      startedBy: staff?.userId ?? null,
    });

    const statusCode = result.runId ? 200 : 500;
    return NextResponse.json(result, { status: statusCode });
  } catch (error) {
    console.error("POST /api/pipeline/run error:", error);
    return NextResponse.json({ error: "Unexpected server error." }, { status: 500 });
  }
}
