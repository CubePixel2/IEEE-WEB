import type { SupabaseClient } from "@supabase/supabase-js";
import type { Opportunity } from "@/types/database";
import { getDeadlineCountdown } from "@/lib/deadline";
import { getSafeExternalUrl } from "@/lib/utils";

export type EmailAlertType = "new_opportunity" | "expiring_soon";

export interface SendAlertSummary {
  ok: boolean;
  alertType: EmailAlertType;
  eligibleCount: number;
  sentCount: number;
  simulatedCount: number;
  failedCount: number;
  skippedDuplicates: number;
}

interface OptedInUser {
  id: string;
  email: string;
  full_name: string | null;
  email_alerts_enabled: boolean;
  email_alert_expiring_enabled: boolean;
  email_alert_categories: string[] | null;
}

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
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(parsed);
}

/**
 * Clean, responsive HTML template for new opportunity and expiring-soon alerts.
 */
export function buildOpportunityAlertHtml({
  alertType,
  opportunity,
  siteUrl,
  settingsUrl,
  recipientName,
  countdownLabel,
}: {
  alertType: EmailAlertType;
  opportunity: Opportunity;
  siteUrl: string;
  settingsUrl: string;
  recipientName?: string | null;
  countdownLabel?: string;
}): string {
  const cleanSiteUrl =
    getSafeExternalUrl(siteUrl)?.replace(/\/$/, "") || "http://localhost:3000";
  const safeSettingsUrl =
    getSafeExternalUrl(settingsUrl) || `${cleanSiteUrl}/settings`;
  const detailUrl = `${cleanSiteUrl}/opportunities/${encodeURIComponent(
    opportunity.slug
  )}`;
  const catName = opportunity.categories?.name || "Opportunity";
  const deadlineText = formatReadableDate(opportunity.deadline);
  const greetingName = recipientName?.trim() || "Student";

  const isExpiring = alertType === "expiring_soon";
  const headerAccent = isExpiring ? "#c2410c" : "#00629B";
  const badgeBg = isExpiring ? "#fff7ed" : "#f0f9ff";
  const badgeColor = isExpiring ? "#c2410c" : "#00629B";
  const heading = isExpiring
    ? "Saved Opportunity Expiring Soon"
    : "New Verified Opportunity Posted";
  const leadText = isExpiring
    ? `Hi ${escapeHtml(greetingName)}, an opportunity you saved is closing soon (${escapeHtml(
        countdownLabel || "within 3 days"
      )}). Don't miss the deadline.`
    : `Hi ${escapeHtml(
        greetingName
      )}, a new opportunity matching your alert preferences has been published on IEEE Kerala Hub.`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(heading)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;padding:28px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;background:#ffffff;">
          <tr>
            <td style="background:${headerAccent};padding:22px 24px;color:#ffffff;">
              <p style="margin:0 0 4px 0;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;opacity:0.9;">
                IEEE Kerala Opportunity Hub
              </p>
              <h1 style="margin:0;font-size:20px;line-height:1.3;font-weight:700;">
                ${escapeHtml(heading)}
              </h1>
            </td>
          </tr>
          <tr>
            <td style="padding:24px;">
              <p style="margin:0 0 18px 0;font-size:14px;line-height:1.6;color:#334155;">
                ${leadText}
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;">
                <tr>
                  <td style="padding:18px;">
                    <span style="display:inline-block;padding:4px 10px;border-radius:999px;font-size:11px;font-weight:700;background:${badgeBg};color:${badgeColor};">
                      ${escapeHtml(catName)}
                    </span>
                    ${
                      isExpiring && countdownLabel
                        ? `<span style="display:inline-block;margin-left:8px;padding:4px 10px;border-radius:999px;font-size:11px;font-weight:700;background:#fef2f2;color:#b91c1c;">${escapeHtml(
                            countdownLabel
                          )}</span>`
                        : ""
                    }
                    <h2 style="margin:12px 0 8px 0;font-size:18px;line-height:1.35;color:#0f172a;">
                      ${escapeHtml(opportunity.title)}
                    </h2>
                    <p style="margin:0 0 12px 0;font-size:14px;line-height:1.55;color:#475569;">
                      ${escapeHtml(opportunity.summary)}
                    </p>
                    ${
                      deadlineText
                        ? `<p style="margin:0 0 14px 0;font-size:13px;color:#334155;"><strong>Deadline:</strong> ${escapeHtml(
                            deadlineText
                          )} (IST)</p>`
                        : ""
                    }
                    <a href="${escapeHtml(
                      detailUrl
                    )}" style="display:inline-block;padding:10px 18px;border-radius:8px;background:${headerAccent};color:#ffffff;font-size:13px;font-weight:600;text-decoration:none;">
                      View Full Opportunity &rarr;
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 24px;border-top:1px solid #e2e8f0;background:#f8fafc;text-align:center;font-size:12px;line-height:1.6;color:#64748b;">
              You are receiving this email because you enabled email alerts in your account settings.<br />
              <a href="${escapeHtml(
                safeSettingsUrl
              )}" style="color:#00629B;text-decoration:underline;font-weight:500;">Manage email alert preferences</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function deliverSingleAlert({
  supabase,
  user,
  opportunity,
  alertType,
  subject,
  html,
  apiKey,
  fromEmail,
}: {
  supabase: SupabaseClient;
  user: Pick<OptedInUser, "id" | "email">;
  opportunity: Opportunity;
  alertType: EmailAlertType;
  subject: string;
  html: string;
  apiKey: string | undefined;
  fromEmail: string;
}): Promise<"sent" | "simulated" | "failed"> {
  if (!apiKey) {
    await supabase.from("email_alert_logs").insert({
      user_id: user.id,
      recipient_email: user.email,
      alert_type: alertType,
      opportunity_id: opportunity.id,
      subject,
      status: "simulated",
      error_message: "RESEND_API_KEY is not configured — alert recorded as simulated.",
    });
    return "simulated";
  }

  try {
    const response = await fetch(RESEND_EMAIL_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [user.email],
        subject,
        html,
      }),
    });

    if (!response.ok) {
      const bodyText = await response.text();
      throw new Error(`Resend error (${response.status}): ${bodyText.slice(0, 350)}`);
    }

    await supabase.from("email_alert_logs").insert({
      user_id: user.id,
      recipient_email: user.email,
      alert_type: alertType,
      opportunity_id: opportunity.id,
      subject,
      status: "sent",
      error_message: null,
    });
    return "sent";
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to send alert email.";
    await supabase.from("email_alert_logs").insert({
      user_id: user.id,
      recipient_email: user.email,
      alert_type: alertType,
      opportunity_id: opportunity.id,
      subject,
      status: "failed",
      error_message: message.slice(0, 1000),
    });
    return "failed";
  }
}

/**
 * Sends email alerts to opted-in users interested in the newly published opportunity's category.
 * Empty `email_alert_categories` means the user opted into all categories.
 */
export async function sendNewOpportunityAlerts({
  supabase,
  opportunity,
}: {
  supabase: SupabaseClient;
  opportunity: Opportunity;
}): Promise<SendAlertSummary> {
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000";
  const settingsUrl = `${siteUrl.replace(/\/$/, "")}/settings`;
  const fromEmail =
    process.env.NEWSLETTER_FROM_EMAIL?.trim() ||
    "IEEE Kerala Hub <onboarding@resend.dev>";
  const apiKey = process.env.RESEND_API_KEY?.trim();

  const { data: usersData, error: usersErr } = await supabase
    .from("users")
    .select(
      "id, email, full_name, email_alerts_enabled, email_alert_expiring_enabled, email_alert_categories"
    )
    .eq("email_alerts_enabled", true);

  if (usersErr || !usersData || usersData.length === 0) {
    return {
      ok: !usersErr,
      alertType: "new_opportunity",
      eligibleCount: 0,
      sentCount: 0,
      simulatedCount: 0,
      failedCount: 0,
      skippedDuplicates: 0,
    };
  }

  const eligibleUsers = (usersData as OptedInUser[]).filter((u) => {
    const prefs = u.email_alert_categories ?? [];
    return prefs.length === 0 || prefs.includes(opportunity.category_id);
  });

  if (eligibleUsers.length === 0) {
    return {
      ok: true,
      alertType: "new_opportunity",
      eligibleCount: 0,
      sentCount: 0,
      simulatedCount: 0,
      failedCount: 0,
      skippedDuplicates: 0,
    };
  }

  const { data: existingLogs } = await supabase
    .from("email_alert_logs")
    .select("user_id")
    .eq("alert_type", "new_opportunity")
    .eq("opportunity_id", opportunity.id)
    .in("status", ["sent", "simulated"]);

  const alreadySentIds = new Set(
    (existingLogs ?? [])
      .map((l) => l.user_id as string | null)
      .filter((id): id is string => Boolean(id))
  );

  const catLabel = opportunity.categories?.name || "Opportunity";
  const subject = `New ${catLabel}: ${opportunity.title}`;

  let sentCount = 0;
  let simulatedCount = 0;
  let failedCount = 0;
  let skippedDuplicates = 0;

  for (const user of eligibleUsers) {
    if (alreadySentIds.has(user.id)) {
      skippedDuplicates += 1;
      continue;
    }

    const html = buildOpportunityAlertHtml({
      alertType: "new_opportunity",
      opportunity,
      siteUrl,
      settingsUrl,
      recipientName: user.full_name,
    });

    const result = await deliverSingleAlert({
      supabase,
      user,
      opportunity,
      alertType: "new_opportunity",
      subject,
      html,
      apiKey,
      fromEmail,
    });

    if (result === "sent") sentCount += 1;
    else if (result === "simulated") simulatedCount += 1;
    else failedCount += 1;
  }

  return {
    ok: failedCount === 0,
    alertType: "new_opportunity",
    eligibleCount: eligibleUsers.length,
    sentCount,
    simulatedCount,
    failedCount,
    skippedDuplicates,
  };
}

/**
 * Checks saved (bookmarked) opportunities closing within the next 3 days and sends
 * one reminder email per (user, opportunity) to opted-in users.
 */
export async function sendExpiringBookmarkAlerts({
  supabase,
}: {
  supabase: SupabaseClient;
}): Promise<SendAlertSummary> {
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000";
  const settingsUrl = `${siteUrl.replace(/\/$/, "")}/settings`;
  const fromEmail =
    process.env.NEWSLETTER_FROM_EMAIL?.trim() ||
    "IEEE Kerala Hub <onboarding@resend.dev>";
  const apiKey = process.env.RESEND_API_KEY?.trim();

  const { data: usersData, error: usersErr } = await supabase
    .from("users")
    .select(
      "id, email, full_name, email_alerts_enabled, email_alert_expiring_enabled, email_alert_categories"
    )
    .eq("email_alerts_enabled", true)
    .eq("email_alert_expiring_enabled", true);

  if (usersErr || !usersData || usersData.length === 0) {
    return {
      ok: !usersErr,
      alertType: "expiring_soon",
      eligibleCount: 0,
      sentCount: 0,
      simulatedCount: 0,
      failedCount: 0,
      skippedDuplicates: 0,
    };
  }

  const userMap = new Map((usersData as OptedInUser[]).map((u) => [u.id, u]));
  const optedInUserIds = Array.from(userMap.keys());

  const { data: bookmarksData, error: bmErr } = await supabase
    .from("bookmarks")
    .select(
      "user_id, opportunity_id, opportunities(*, categories(id, name, slug, color, icon))"
    )
    .in("user_id", optedInUserIds);

  if (bmErr || !bookmarksData || bookmarksData.length === 0) {
    return {
      ok: !bmErr,
      alertType: "expiring_soon",
      eligibleCount: 0,
      sentCount: 0,
      simulatedCount: 0,
      failedCount: 0,
      skippedDuplicates: 0,
    };
  }

  const { data: existingLogs } = await supabase
    .from("email_alert_logs")
    .select("user_id, opportunity_id")
    .eq("alert_type", "expiring_soon")
    .in("user_id", optedInUserIds)
    .in("status", ["sent", "simulated"]);

  const dedupeSet = new Set(
    (existingLogs ?? []).map((l) => `${l.user_id}:${l.opportunity_id}`)
  );

  const nowMs = Date.now();
  let eligibleCount = 0;
  let sentCount = 0;
  let simulatedCount = 0;
  let failedCount = 0;
  let skippedDuplicates = 0;

  for (const row of bookmarksData as Array<{
    user_id: string;
    opportunity_id: string;
    opportunities: Opportunity | Opportunity[] | null;
  }>) {
    const opp = Array.isArray(row.opportunities)
      ? row.opportunities[0]
      : row.opportunities;
    if (!opp || opp.status !== "published" || !opp.deadline) continue;

    const countdown = getDeadlineCountdown(opp.deadline, nowMs);
    // Only notify when strictly in the future and less than 3 days away.
    if (!countdown.isUrgent || countdown.status === "expired") continue;

    const user = userMap.get(row.user_id);
    if (!user) continue;

    eligibleCount += 1;

    const dedupeKey = `${user.id}:${opp.id}`;
    if (dedupeSet.has(dedupeKey)) {
      skippedDuplicates += 1;
      continue;
    }

    const subject = `Expiring Soon (${countdown.label}): ${opp.title}`;
    const html = buildOpportunityAlertHtml({
      alertType: "expiring_soon",
      opportunity: opp,
      siteUrl,
      settingsUrl,
      recipientName: user.full_name,
      countdownLabel: countdown.label,
    });

    const result = await deliverSingleAlert({
      supabase,
      user,
      opportunity: opp,
      alertType: "expiring_soon",
      subject,
      html,
      apiKey,
      fromEmail,
    });

    if (result === "sent") sentCount += 1;
    else if (result === "simulated") simulatedCount += 1;
    else failedCount += 1;
  }

  return {
    ok: failedCount === 0,
    alertType: "expiring_soon",
    eligibleCount,
    sentCount,
    simulatedCount,
    failedCount,
    skippedDuplicates,
  };
}
