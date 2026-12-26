import type { SupabaseClient } from "@supabase/supabase-js";
import type { Opportunity } from "@/types/database";
import { getSafeExternalUrl } from "@/lib/utils";

const META_GRAPH_VERSION = "v21.0";

export interface WhatsAppDigestStubInput {
  subject: string;
  opportunities: Opportunity[];
  recipientCount?: number;
}

export interface WhatsAppDigestStubResult {
  configured: boolean;
  status: "unconfigured" | "ready" | "stubbed";
  message: string;
}

export interface SendWhatsAppMessageOptions {
  to: string;
  text: string;
  mode?: "text" | "template";
  templateName?: string;
  templateLanguage?: string;
  templateParameters?: string[];
}

export interface SendWhatsAppMessageResult {
  ok: boolean;
  to: string;
  messageId?: string;
  error?: string;
}

export interface SendWhatsAppDigestOptions {
  supabase: SupabaseClient;
  testNumber?: string;
  dryRun?: boolean;
  mode?: "text" | "template";
  customMessage?: string;
}

export interface SendWhatsAppDigestResult {
  ok: boolean;
  configured: boolean;
  status: "sent" | "simulated" | "failed" | "dry_run";
  mode: "text" | "template";
  recipientCount: number;
  sentCount: number;
  failedCount: number;
  opportunityIds: string[];
  previewText: string;
  logId: string | null;
  errorMessage: string | null;
  errors?: Array<{ to: string; error: string }>;
}

export function isWhatsAppConfigured(): boolean {
  return Boolean(
    process.env.WHATSAPP_API_TOKEN?.trim() &&
      process.env.WHATSAPP_PHONE_NUMBER_ID?.trim()
  );
}

/**
 * Normalizes a phone number into Meta Graph API format (digits only, E.164 without '+').
 * Automatically prepends India country code '91' for 10-digit mobile numbers.
 */
export function normalizeWhatsAppNumber(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) {
    return `91${digits}`;
  }
  if (digits.length >= 11 && digits.length <= 15) {
    return digits;
  }
  return null;
}

/**
 * Formats verified opportunities into clean, concise WhatsApp markdown text.
 */
export function buildWhatsAppDigestText(input: {
  subject: string;
  opportunities: Opportunity[];
  siteUrl: string;
}): string {
  const cleanSite =
    getSafeExternalUrl(input.siteUrl)?.replace(/\/$/, "") || "http://localhost:3000";

  const lines: string[] = [
    `*${input.subject}*`,
    "Verified updates from IEEE Kerala Hub:",
    "",
  ];

  input.opportunities.slice(0, 5).forEach((opp, idx) => {
    const deadline = opp.deadline ? ` (Deadline: ${opp.deadline})` : "";
    const detailUrl = `${cleanSite}/opportunities/${encodeURIComponent(opp.slug)}`;
    lines.push(`${idx + 1}. *${opp.title}*${deadline}`);
    lines.push(`   ${opp.summary.slice(0, 140)}${opp.summary.length > 140 ? "..." : ""}`);
    lines.push(`   ${detailUrl}`);
    lines.push("");
  });

  lines.push(`Browse all: ${cleanSite}/opportunities`);
  return lines.join("\n").slice(0, 4000);
}

/**
 * Sends a single WhatsApp message via Meta Business Cloud API (fetch-based,
 * compatible with both Node.js and Cloudflare Workers).
 */
export async function sendWhatsAppMessage(
  options: SendWhatsAppMessageOptions
): Promise<SendWhatsAppMessageResult> {
  const token = process.env.WHATSAPP_API_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();

  const normalizedTo = normalizeWhatsAppNumber(options.to);
  if (!normalizedTo) {
    return {
      ok: false,
      to: options.to,
      error: "Invalid phone number (expected 10-15 digits, e.g. +919876543210).",
    };
  }

  if (!token || !phoneNumberId) {
    return {
      ok: false,
      to: normalizedTo,
      error: "WHATSAPP_API_TOKEN or WHATSAPP_PHONE_NUMBER_ID is not configured.",
    };
  }

  const endpoint = `https://graph.facebook.com/${META_GRAPH_VERSION}/${encodeURIComponent(
    phoneNumberId
  )}/messages`;

  const mode = options.mode ?? "text";
  const templateName =
    options.templateName?.trim() ||
    process.env.WHATSAPP_TEMPLATE_NAME?.trim() ||
    "hello_world";
  const templateLang =
    options.templateLanguage?.trim() ||
    process.env.WHATSAPP_TEMPLATE_LANG?.trim() ||
    "en_US";

  const payload =
    mode === "template"
      ? {
          messaging_product: "whatsapp",
          to: normalizedTo,
          type: "template",
          template: {
            name: templateName,
            language: { code: templateLang },
            ...(options.templateParameters && options.templateParameters.length > 0
              ? {
                  components: [
                    {
                      type: "body",
                      parameters: options.templateParameters.map((val) => ({
                        type: "text",
                        text: val.slice(0, 1024),
                      })),
                    },
                  ],
                }
              : {}),
          },
        }
      : {
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: normalizedTo,
          type: "text",
          text: {
            preview_url: true,
            body: options.text.slice(0, 4096),
          },
        };

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const json = (await res.json().catch(() => ({}))) as {
      messages?: Array<{ id?: string }>;
      error?: { message?: string };
    };

    if (!res.ok) {
      return {
        ok: false,
        to: normalizedTo,
        error:
          json?.error?.message || `WhatsApp Cloud API error (${res.status})`,
      };
    }

    return {
      ok: true,
      to: normalizedTo,
      messageId: json?.messages?.[0]?.id,
    };
  } catch (err) {
    return {
      ok: false,
      to: normalizedTo,
      error: err instanceof Error ? err.message : "Network error calling Meta Graph API.",
    };
  }
}

/**
 * Compatibility helper used by sendWeeklyDigest() to report live WhatsApp readiness.
 */
export async function sendWhatsAppDigestStub(
  input: WhatsAppDigestStubInput
): Promise<WhatsAppDigestStubResult> {
  if (!isWhatsAppConfigured()) {
    return {
      configured: false,
      status: "unconfigured",
      message:
        "WhatsApp Business Cloud API is not configured (set WHATSAPP_API_TOKEN and WHATSAPP_PHONE_NUMBER_ID to enable).",
    };
  }

  return {
    configured: true,
    status: "ready",
    message: `WhatsApp Cloud API is ready (${input.opportunities.length} items, ${input.recipientCount ?? 0} potential opt-in recipients).`,
  };
}

/**
 * Sends or simulates a WhatsApp notification broadcast to opted-in subscribers
 * (or a single test number) and records the run in public.newsletter_logs.
 */
export async function sendWhatsAppDigest(
  options: SendWhatsAppDigestOptions
): Promise<SendWhatsAppDigestResult> {
  const { supabase, testNumber, dryRun = false, customMessage } = options;
  const mode: "text" | "template" = options.mode ?? "text";
  const configured = isWhatsAppConfigured();
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000";

  const dateLabel = new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date());
  const subject = `[WhatsApp] IEEE Kerala Updates — ${dateLabel}`;

  const weekAgoIso = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const { data: recentData } = await supabase
    .from("opportunities")
    .select("*, categories(id, name, slug, color, icon)")
    .eq("status", "published")
    .gte("published_at", weekAgoIso)
    .order("published_at", { ascending: false })
    .limit(5);

  let opportunities = (recentData ?? []) as Opportunity[];
  if (opportunities.length === 0) {
    const { data: latestData } = await supabase
      .from("opportunities")
      .select("*, categories(id, name, slug, color, icon)")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(5);
    opportunities = (latestData ?? []) as Opportunity[];
  }

  const opportunityIds = opportunities.map((o) => o.id);
  const previewText = customMessage?.trim()
    ? customMessage.trim()
    : buildWhatsAppDigestText({ subject: `IEEE Kerala Hub — ${dateLabel}`, opportunities, siteUrl });

  let targets: string[] = [];
  if (testNumber?.trim()) {
    const norm = normalizeWhatsAppNumber(testNumber.trim());
    if (!norm) {
      return {
        ok: false,
        configured,
        status: "failed",
        mode,
        recipientCount: 0,
        sentCount: 0,
        failedCount: 1,
        opportunityIds,
        previewText,
        logId: null,
        errorMessage: "Invalid test WhatsApp number. Include country code (e.g. +919876543210).",
      };
    }
    targets = [norm];
  } else {
    const { data: subRows } = await supabase
      .from("subscribers")
      .select("whatsapp_number")
      .eq("is_active", true)
      .eq("whatsapp_opt_in", true)
      .not("whatsapp_number", "is", null);

    targets = Array.from(
      new Set(
        (subRows ?? [])
          .map((r) => normalizeWhatsAppNumber(String(r.whatsapp_number || "")))
          .filter((n): n is string => Boolean(n))
      )
    );
  }

  if (dryRun) {
    return {
      ok: true,
      configured,
      status: "dry_run",
      mode,
      recipientCount: targets.length,
      sentCount: 0,
      failedCount: 0,
      opportunityIds,
      previewText,
      logId: null,
      errorMessage: null,
    };
  }

  if (!configured || targets.length === 0) {
    const reason = !configured
      ? "WHATSAPP_API_TOKEN or WHATSAPP_PHONE_NUMBER_ID is missing — logged as simulated."
      : "No active WhatsApp opt-in subscribers found — logged as simulated.";

    const { data: logRow } = await supabase
      .from("newsletter_logs")
      .insert({
        subject,
        recipient_count: targets.length,
        opportunity_ids: opportunityIds,
        status: "simulated",
        error_message: reason,
      })
      .select("id")
      .single();

    return {
      ok: true,
      configured,
      status: "simulated",
      mode,
      recipientCount: targets.length,
      sentCount: 0,
      failedCount: 0,
      opportunityIds,
      previewText,
      logId: (logRow?.id as string) ?? null,
      errorMessage: reason,
    };
  }

  const errors: Array<{ to: string; error: string }> = [];
  let sentCount = 0;

  for (const to of targets) {
    const result = await sendWhatsAppMessage({
      to,
      text: previewText,
      mode,
      templateParameters:
        mode === "template" && process.env.WHATSAPP_TEMPLATE_NAME?.trim()
          ? [dateLabel, String(opportunities.length)]
          : undefined,
    });
    if (result.ok) {
      sentCount += 1;
    } else {
      errors.push({ to, error: result.error || "Unknown WhatsApp API error" });
    }
  }

  const status = sentCount > 0 ? "sent" : "failed";
  const errorMessage =
    errors.length > 0
      ? `${errors.length} failed. First error: ${errors[0].error}`
      : null;

  const { data: logRow } = await supabase
    .from("newsletter_logs")
    .insert({
      subject,
      recipient_count: sentCount,
      opportunity_ids: opportunityIds,
      status,
      error_message: errorMessage,
    })
    .select("id")
    .single();

  return {
    ok: sentCount > 0,
    configured,
    status,
    mode,
    recipientCount: targets.length,
    sentCount,
    failedCount: errors.length,
    opportunityIds,
    previewText,
    logId: (logRow?.id as string) ?? null,
    errorMessage,
    errors: errors.length > 0 ? errors.slice(0, 10) : undefined,
  };
}
