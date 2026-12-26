import type { Metadata } from "next";
import { getStaffSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { RequireStaffLayout } from "@/components/admin/require-staff-layout";
import { PipelineConsole } from "@/components/admin/pipeline-console";
import { isWhatsAppConfigured } from "@/lib/newsletter/whatsapp";
import type { NewsletterLog, Opportunity, PipelineRun } from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "AI Pipeline & Digest",
};

export default async function AdminPipelinePage() {
  const session = await getStaffSession();
  if (!session) {
    return <RequireStaffLayout>{null}</RequireStaffLayout>;
  }

  const supabase = await createClient();
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const [runsRes, logsRes, recentOppsRes, sourcesCountRes, subsCountRes, waOptInCountRes] =
    await Promise.all([
    supabase
      .from("pipeline_runs")
      .select("*")
      .order("started_at", { ascending: false })
      .limit(20),
    supabase
      .from("newsletter_logs")
      .select("*")
      .order("sent_at", { ascending: false })
      .limit(15),
    supabase
      .from("opportunities")
      .select("*, categories(id, name, slug, color, icon)")
      .eq("status", "published")
      .gte("published_at", sevenDaysAgo)
      .order("published_at", { ascending: false })
      .limit(20),
    supabase
      .from("data_sources")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true),
    supabase
      .from("subscribers")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true),
    supabase
      .from("subscribers")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true)
      .eq("whatsapp_opt_in", true)
      .not("whatsapp_number", "is", null),
  ]);

  const envStatus = [
    {
      name: "FIRECRAWL_API_KEY",
      purpose: "Scrapes live webpages & portals into clean markdown.",
      configured: Boolean(process.env.FIRECRAWL_API_KEY),
      fallback: "Uses built-in fetch/mock extraction.",
    },
    {
      name: "GEMINI_API_KEY",
      purpose: "Summarizes, classifies, and extracts deadlines with Gemini.",
      configured: Boolean(process.env.GEMINI_API_KEY),
      fallback: "Uses heuristic/template summarization.",
    },
    {
      name: "RESEND_API_KEY",
      purpose: "Delivers weekly newsletter digests via Resend.",
      configured: Boolean(process.env.RESEND_API_KEY),
      fallback: "Logs digest runs as simulated.",
    },
    {
      name: "NEWSLETTER_FROM_EMAIL",
      purpose: "Verified sender address for weekly emails.",
      configured: Boolean(process.env.NEWSLETTER_FROM_EMAIL),
      fallback: "Defaults to Resend onboarding/simulated mode.",
    },
    {
      name: "CRON_SECRET",
      purpose: "Authorizes scheduled cron triggers for pipeline & digest routes.",
      configured: Boolean(process.env.CRON_SECRET),
      fallback: "Cron bearer endpoint rejects requests until set.",
    },
    {
      name: "WHATSAPP_API_TOKEN",
      purpose: "Meta Business Cloud API bearer token for WhatsApp broadcasts.",
      configured: Boolean(process.env.WHATSAPP_API_TOKEN?.trim()),
      fallback: "Logs WhatsApp broadcasts as simulated.",
    },
    {
      name: "WHATSAPP_PHONE_NUMBER_ID",
      purpose: "WhatsApp Business sender Phone Number ID from Meta Developer Console.",
      configured: Boolean(process.env.WHATSAPP_PHONE_NUMBER_ID?.trim()),
      fallback: "Logs WhatsApp broadcasts as simulated.",
    },
  ];

  return (
    <RequireStaffLayout>
      <PipelineConsole
        initialRuns={(runsRes.data ?? []) as PipelineRun[]}
        initialLogs={(logsRes.data ?? []) as NewsletterLog[]}
        recentOpportunities={(recentOppsRes.data ?? []) as Opportunity[]}
        activeSourceCount={sourcesCountRes.count ?? 0}
        activeSubscriberCount={subsCountRes.count ?? 0}
        whatsappOptInCount={waOptInCountRes.count ?? 0}
        whatsappConfigured={isWhatsAppConfigured()}
        envStatus={envStatus}
      />
    </RequireStaffLayout>
  );
}
