import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession, getCurrentUserSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getInstinctSettings } from "@/lib/instinct/settings";
import { isConfiguredPublishableKey } from "@/lib/instinct/config";

const updateSchema = z.object({
  enabled: z.boolean(),
  floatingEnabled: z.boolean(),
  publishableKey: z
    .string()
    .trim()
    .min(7, "Publishable key must start with ist_pk_")
    .max(200)
    .refine((val) => val.startsWith("ist_pk_"), {
      message: "Instinct publishable keys must start with 'ist_pk_'.",
    }),
  defaultAgent: z.string().trim().min(1).max(80),
  welcomeTitle: z.string().trim().min(3).max(120),
  roleAgents: z.object({
    public: z.string().trim().min(1).max(80),
    ieee_member: z.string().trim().min(1).max(80),
    ieee_pes_member: z.string().trim().min(1).max(80),
    ieee_execom: z.string().trim().min(1).max(80),
    tech: z.string().trim().min(1).max(80),
    admin: z.string().trim().min(1).max(80),
    dev: z.string().trim().min(1).max(80),
  }),
});

export async function GET() {
  const [settings, session] = await Promise.all([
    getInstinctSettings(),
    getCurrentUserSession(),
  ]);

  const isAdmin = session && (session.profile.role === "admin" || session.profile.role === "dev");

  if (!isAdmin) {
    return NextResponse.json({
      settings: {
        enabled: settings.enabled,
        floatingEnabled: settings.floatingEnabled,
        welcomeTitle: settings.welcomeTitle,
        defaultAgent: "default",
        publishableKey: "",
        roleAgents: {
          public: "default",
          ieee_member: "default",
          ieee_pes_member: "default",
          ieee_execom: "default",
          tech: "default",
          admin: "default",
          dev: "default",
        },
      },
      isAuthenticated: Boolean(session),
    });
  }

  return NextResponse.json({
    settings,
    isLiveKey: isConfiguredPublishableKey(settings.publishableKey),
    sdkInstalled: false,
    userRole: session.profile.role,
    userName: session.profile.full_name || null,
  });
}

export async function PUT(request: Request) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json(
      { error: "Forbidden. Admin or Dev access required." },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid Instinct settings payload." },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("app_settings")
    .upsert(
      {
        key: "instinct_ai",
        value: parsed.data,
        is_public: true,
        updated_by: admin.userId,
      },
      { onConflict: "key" }
    )
    .select("key, value, updated_at")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({
    settings: data.value,
    isLiveKey: isConfiguredPublishableKey(parsed.data.publishableKey),
    updatedAt: data.updated_at,
  });
}
