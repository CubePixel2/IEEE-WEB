import { NextResponse } from "next/server";
import { z } from "zod";
import { getStaffSession, verifyCronSecret } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { sendWeeklyDigest } from "@/lib/newsletter/resend";

const digestRequestSchema = z
  .object({
    trigger: z.enum(["manual", "cron"]).optional(),
    testEmail: z.string().trim().email("Please provide a valid testEmail.").max(254).optional(),
    dryRun: z.boolean().optional().default(false),
  })
  .optional()
  .default({ dryRun: false });

export async function POST(request: Request) {
  try {
    const isCron = verifyCronSecret(request);
    const staff = isCron ? null : await getStaffSession();

    if (!isCron && !staff) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const rawBody = await request.json().catch(() => ({}));
    const parsed = digestRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid digest request." },
        { status: 400 }
      );
    }

    const supabase = isCron ? createAdminClient() : await createClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "SUPABASE_SERVICE_ROLE_KEY is required for cron digest execution." },
        { status: 503 }
      );
    }

    const result = await sendWeeklyDigest({
      supabase,
      testEmail: parsed.data.testEmail,
      dryRun: parsed.data.dryRun,
    });

    return NextResponse.json(result, { status: result.ok ? 200 : 500 });
  } catch (error) {
    console.error("POST /api/newsletter/digest error:", error);
    return NextResponse.json({ error: "Unexpected server error." }, { status: 500 });
  }
}
