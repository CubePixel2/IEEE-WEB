import type { SupabaseClient } from "@supabase/supabase-js";
import type { Opportunity, Subscriber } from "@/types/database";
import { getSafeExternalUrl } from "@/lib/utils";
import { sendWhatsAppDigestStub, type WhatsAppDigestStubResult } from "@/lib/newsletter/whatsapp";

export interface DigestHtmlInput {
  opportunities: Opportunity[];
  siteUrl: string;
  unsubscribeBaseUrl: string;
  subject?: string;
}

export interface SendWeeklyDigestOptions {
  supabase: SupabaseClient;
  testEmail?: string;
  dryRun?: boolean;
}

export interface SendWeeklyDigestResult {
  ok: boolean;
  status: "sent" | "simulated" | "failed" | "dry_run";
  subject: string;
  recipientCount: number;
  opportunityIds: string[];
  logId: string | null;
  errorMessage: string | null;
  previewHtml?: string;
  whatsapp: WhatsAppDigestStubResult;
}

const RESEND_BATCH_ENDPOINT = "https://api.resend.com/emails/batch";
const RESEND_EMAIL_ENDPOINT = "https://api.resend.com/emails";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatReadableDate(dateStr: string | null): string | null {
  if (!dateStr) return null;
  const parsed = new Date(dateStr.includes("T") ? dateStr : `${dateStr}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(parsed);
}

/**
 * Generates an accessible, responsive HTML newsletter grouped with category badges,
 * summaries, deadlines, and safe links.
 */
export function buildWeeklyDigestHtml({
  opportunities,
  siteUrl,
  unsubscribeBaseUrl,
  subject = "IEEE Kerala Weekly Opportunity Digest",
}: DigestHtmlInput): string {
  const cleanSiteUrl = getSafeExternalUrl(siteUrl)?.replace(/\/$/, "") || "http://localhost:3000";
  const safeUnsubscribe = getSafeExternalUrl(unsubscribeBaseUrl) || `${cleanSiteUrl}/#subscribe`;

  const cardsHtml = opportunities
    .map((opp) => {
      const catName = opp.categories?.name || "Opportunity";
      const catColor = opp.categories?.color || "#00629B";
      const detailUrl = `${cleanSiteUrl}/opportunities/${encodeURIComponent(opp.slug)}`;
      const externalUrl = getSafeExternalUrl(opp.source_url);
      const deadlineLabel = formatReadableDate(opp.deadline);
      const eventDateLabel = formatReadableDate(opp.event_date);

      const metaParts: string[] = [];
      if (deadlineLabel) metaParts.push(`<strong>Deadline:</strong> ${escapeHtml(deadlineLabel)}`);
      if (eventDateLabel) metaParts.push(`<strong>Event:</strong> ${escapeHtml(eventDateLabel)}`);
      if (opp.location) metaParts.push(`<strong>Location:</strong> ${escapeHtml(opp.location)}`);

      return `
        <tr>
          <td style="padding:0 0 18px 0;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e2e8f0;border-radius:10px;background:#ffffff;">
              <tr>
                <td style="padding:20px;">
                  <span style="display:inline-block;padding:4px 10px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:0.03em;text-transform:uppercase;color:${escapeHtml(catColor)};background:#f1f5f9;">
                    ${escapeHtml(catName)}
                  </span>
                  <h2 style="margin:12px 0 8px 0;font-size:18px;line-height:1.35;color:#0f172a;">
                    <a href="${escapeHtml(detailUrl)}" style="color:#0f172a;text-decoration:none;">
                      ${escapeHtml(opp.title)}
                    </a>
                  </h2>
                  <p style="margin:0 0 12px 0;font-size:14px;line-height:1.6;color:#475569;">
                    ${escapeHtml(opp.summary)}
                  </p>
                  ${
                    metaParts.length > 0
                      ? `<p style="margin:0 0 14px 0;font-size:13px;line-height:1.5;color:#334155;">${metaParts.join(" &nbsp;&middot;&nbsp; ")}</p>`
                      : ""
                  }
                  <p style="margin:0;font-size:13px;font-weight:600;">
                    <a href="${escapeHtml(detailUrl)}" style="color:#00629B;text-decoration:none;margin-right:16px;">Read details &rarr;</a>
                    ${
                      externalUrl
                        ? `<a href="${escapeHtml(externalUrl)}" style="color:#475569;text-decoration:underline;">Official source</a>`
                        : ""
                    }
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>`;
    })
    .join("\n");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;padding:28px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;">
          <tr>
            <td style="background:#00629B;border-radius:12px 12px 0 0;padding:28px 28px 24px 28px;color:#ffffff;">
              <p style="margin:0 0 6px 0;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#bae6fd;">
                IEEE Kerala Opportunity &amp; Information Hub
              </p>
              <h1 style="margin:0;font-size:24px;line-height:1.25;font-weight:700;color:#ffffff;">
                ${escapeHtml(subject)}
              </h1>
              <p style="margin:10px 0 0 0;font-size:14px;line-height:1.5;color:#e0f2fe;">
                Verified scholarships, IEEE &amp; PES updates, emerging tech briefs, and upcoming student events curated for Kerala.
              </p>
            </td>
          </tr>
          <tr>
            <td style="background:#f8fafc;padding:24px 0 8px 0;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                ${cardsHtml}
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 20px;border-top:1px solid #e2e8f0;text-align:center;font-size:12px;line-height:1.6;color:#64748b;">
              <p style="margin:0 0 8px 0;">
                Explore all verified opportunities at
                <a href="${escapeHtml(cleanSiteUrl)}" style="color:#00629B;text-decoration:none;font-weight:600;">${escapeHtml(cleanSiteUrl)}</a>
              </p>
              <p style="margin:0;">
                You received this email because you subscribed to the weekly IEEE Kerala Hub digest.
                <a href="${escapeHtml(safeUnsubscribe)}" style="color:#475569;text-decoration:underline;">Unsubscribe or manage preferences</a>.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * Gathers recent published opportunities, builds the responsive digest HTML, sends via
 * the Resend REST API (or simulates when RESEND_API_KEY is unset), and logs the result.
 */
export async function sendWeeklyDigest({
  supabase,
  testEmail,
  dryRun = false,
}: SendWeeklyDigestOptions): Promise<SendWeeklyDigestResult> {
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000";
  const fromEmail =
    process.env.NEWSLETTER_FROM_EMAIL?.trim() ||
    "IEEE Kerala Hub <onboarding@resend.dev>";
  const apiKey = process.env.RESEND_API_KEY?.trim();

  const weekAgoIso = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const dateLabel = new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date());
  const subject = `IEEE Kerala Weekly Digest — ${dateLabel}`;

  // Gather last 7 days of published items, falling back to latest 6
  const { data: recentData } = await supabase
    .from("opportunities")
    .select("*, categories(id, name, slug, color, icon)")
    .eq("status", "published")
    .gte("published_at", weekAgoIso)
    .order("published_at", { ascending: false })
    .limit(12);

  let opportunities = (recentData ?? []) as Opportunity[];
  if (opportunities.length === 0) {
    const { data: latestData } = await supabase
      .from("opportunities")
      .select("*, categories(id, name, slug, color, icon)")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(6);
    opportunities = (latestData ?? []) as Opportunity[];
  }

  const opportunityIds = opportunities.map((o) => o.id);

  // Determine recipients
  let recipients: Array<{ email: string; unsubscribeUrl: string }> = [];
  if (testEmail) {
    recipients = [
      {
        email: testEmail,
        unsubscribeUrl: `${siteUrl.replace(/\/$/, "")}/#subscribe`,
      },
    ];
  } else {
    const { data: subscribersData } = await supabase
      .from("subscribers")
      .select("email, unsubscribe_token, whatsapp_opt_in")
      .eq("is_active", true);

    recipients = ((subscribersData ?? []) as Pick<Subscriber, "email" | "unsubscribe_token">[]).map(
      (sub) => ({
        email: sub.email,
        unsubscribeUrl: `${siteUrl.replace(/\/$/, "")}/?unsubscribe=${encodeURIComponent(
          sub.unsubscribe_token
        )}`,
      })
    );
  }

  const whatsapp = await sendWhatsAppDigestStub({
    subject,
    opportunities,
    recipientCount: recipients.length,
  });

  if (opportunities.length === 0) {
    const errorMessage = "No published opportunities available for digest.";
    const { data: logRow } = dryRun
      ? { data: null }
      : await supabase
          .from("newsletter_logs")
          .insert({
            subject,
            recipient_count: 0,
            opportunity_ids: [],
            status: "simulated",
            error_message: errorMessage,
          })
          .select("id")
          .single();

    return {
      ok: true,
      status: dryRun ? "dry_run" : "simulated",
      subject,
      recipientCount: 0,
      opportunityIds: [],
      logId: (logRow?.id as string) ?? null,
      errorMessage,
      whatsapp,
    };
  }

  const previewHtml = buildWeeklyDigestHtml({
    opportunities,
    siteUrl,
    unsubscribeBaseUrl: `${siteUrl.replace(/\/$/, "")}/#subscribe`,
    subject,
  });

  if (dryRun) {
    return {
      ok: true,
      status: "dry_run",
      subject,
      recipientCount: recipients.length,
      opportunityIds,
      logId: null,
      errorMessage: null,
      previewHtml,
      whatsapp,
    };
  }

  if (!apiKey || recipients.length === 0) {
    const errorMessage = !apiKey
      ? "RESEND_API_KEY is not configured — digest recorded as simulated."
      : "No active subscribers found — digest recorded as simulated.";

    const { data: logRow } = await supabase
      .from("newsletter_logs")
      .insert({
        subject,
        recipient_count: recipients.length,
        opportunity_ids: opportunityIds,
        status: "simulated",
        error_message: errorMessage,
      })
      .select("id")
      .single();

    return {
      ok: true,
      status: "simulated",
      subject,
      recipientCount: recipients.length,
      opportunityIds,
      logId: (logRow?.id as string) ?? null,
      errorMessage,
      previewHtml,
      whatsapp,
    };
  }

  // Send individual personalized emails (no cross-subscriber email exposure)
  try {
    if (recipients.length === 1) {
      const target = recipients[0];
      const html = buildWeeklyDigestHtml({
        opportunities,
        siteUrl,
        unsubscribeBaseUrl: target.unsubscribeUrl,
        subject,
      });

      const response = await fetch(RESEND_EMAIL_ENDPOINT, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [target.email],
          subject,
          html,
        }),
      });

      if (!response.ok) {
        const bodyText = await response.text();
        throw new Error(`Resend API error (${response.status}): ${bodyText.slice(0, 400)}`);
      }
    } else {
      // Resend batch endpoint accepts up to 100 emails per call
      const chunkSize = 100;
      for (let i = 0; i < recipients.length; i += chunkSize) {
        const chunk = recipients.slice(i, i + chunkSize).map((target) => ({
          from: fromEmail,
          to: [target.email],
          subject,
          html: buildWeeklyDigestHtml({
            opportunities,
            siteUrl,
            unsubscribeBaseUrl: target.unsubscribeUrl,
            subject,
          }),
        }));

        const response = await fetch(RESEND_BATCH_ENDPOINT, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(chunk),
        });

        if (!response.ok) {
          const bodyText = await response.text();
          throw new Error(`Resend batch API error (${response.status}): ${bodyText.slice(0, 400)}`);
        }
      }
    }

    const { data: logRow } = await supabase
      .from("newsletter_logs")
      .insert({
        subject,
        recipient_count: recipients.length,
        opportunity_ids: opportunityIds,
        status: "sent",
        error_message: null,
      })
      .select("id")
      .single();

    return {
      ok: true,
      status: "sent",
      subject,
      recipientCount: recipients.length,
      opportunityIds,
      logId: (logRow?.id as string) ?? null,
      errorMessage: null,
      whatsapp,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Failed to send newsletter.";
    const { data: logRow } = await supabase
      .from("newsletter_logs")
      .insert({
        subject,
        recipient_count: 0,
        opportunity_ids: opportunityIds,
        status: "failed",
        error_message: errorMessage.slice(0, 1000),
      })
      .select("id")
      .single();

    return {
      ok: false,
      status: "failed",
      subject,
      recipientCount: 0,
      opportunityIds,
      logId: (logRow?.id as string) ?? null,
      errorMessage,
      whatsapp,
    };
  }
}
