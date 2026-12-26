import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession, verifyCronSecret } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { sendWhatsAppDigest } from "@/lib/newsletter/whatsapp";

const requestSchema = z
  .object({
    testNumber: z.string().trim().max(24).optional(),
    dryRun: z.boolean().optional().default(false),
    mode: z.enum(["text", "template"]).optional().default("text"),
    customMessage: z.string().trim().max(3500).optional(),
  })
  .optional()
  .default({ dryRun: false, mode: "text" });

export async function POST(request: Request) {
  try {
    const isCron = verifyCronSecret(request);
    const admin = isCron ? null : await getAdminSession();

    if (!isCron && !admin) {
      return NextResponse.json(
        { error: "Forbidden. Admin or Dev access required." },
        { status: 403 }
      );
    }

    const rawBody = await request.json().catch(() => ({}));
    const parsed = requestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid WhatsApp request." },
        { status: 400 }
      );
    }

    const supabase = isCron ? createAdminClient() : await createClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "SUPABASE_SERVICE_ROLE_KEY is required for cron WhatsApp dispatch." },
        { status: 503 }
      );
    }

    const result = await sendWhatsAppDigest({
      supabase,
      testNumber: parsed.data.testNumber || undefined,
      dryRun: parsed.data.dryRun,
      mode: parsed.data.mode,
      customMessage: parsed.data.customMessage || undefined,
    });

    return NextResponse.json(result, { status: result.ok ? 200 : 502 });
  } catch (error) {
    console.error("POST /api/notifications/whatsapp error:", error);
    return NextResponse.json({ error: "Unexpected server error." }, { status: 500 });
  }
}
