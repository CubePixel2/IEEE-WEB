import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Database,
  Shield,
  Terminal,
  Users,
  XCircle,
  Settings,
  BarChart3,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ROLE_DEFINITIONS, ROLE_ORDER } from "@/lib/rbac";
import { cn } from "@/lib/utils";
import { RequireDevLayout } from "@/components/dev/require-dev-layout";
import { PerformanceModeToggle } from "@/components/admin/performance-mode-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Developer Panel | IEEE Kerala Hub",
  robots: { index: false, follow: false },
};

const TABLES = [
  "users",
  "categories",
  "opportunities",
  "verification_queue",
  "data_sources",
  "subscribers",
  "pipeline_runs",
  "newsletter_logs",
  "role_announcements",
  "app_settings",
] as const;

const ENV_CHECK_KEYS = [
  { key: "NEXT_PUBLIC_SUPABASE_URL", scope: "Public", purpose: "Supabase project endpoint" },
  { key: "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", scope: "Public", purpose: "Client auth & RLS key" },
  { key: "NEXT_PUBLIC_SITE_URL", scope: "Public", purpose: "Canonical site URL" },
  { key: "NEXT_PUBLIC_INSTINCT_PUBLISHABLE_KEY", scope: "Public", purpose: "Instinct AI fallback key" },
  { key: "SUPABASE_SERVICE_ROLE_KEY", scope: "Server", purpose: "Cron & subscription activation" },
  { key: "FIRECRAWL_API_KEY", scope: "Server", purpose: "Web scraping pipeline" },
  { key: "GEMINI_API_KEY", scope: "Server", purpose: "AI extraction & chat assistant" },
  { key: "RESEND_API_KEY", scope: "Server", purpose: "Weekly email digest delivery" },
  { key: "NEWSLETTER_FROM_EMAIL", scope: "Server", purpose: "Digest sender address" },
  { key: "WHATSAPP_API_TOKEN", scope: "Server", purpose: "Meta WhatsApp Cloud API token" },
  { key: "WHATSAPP_PHONE_NUMBER_ID", scope: "Server", purpose: "WhatsApp Business sender ID" },
  { key: "CRON_SECRET", scope: "Server", purpose: "Cloudflare Worker auth token" },
] as const;

const CRON_SCHEDULES = [
  {
    expression: "0 */12 * * *",
    label: "12-Hour Pipeline Scrape",
    cadence: "Every 12 hours at 00:00 & 12:00 UTC (05:30 & 17:30 IST)",
    endpoint: "/api/pipeline/run",
  },
  {
    expression: "0 4 * * 1",
    label: "Weekly Digest Newsletter",
    cadence: "Every Monday at 04:00 UTC (09:30 IST)",
    endpoint: "/api/newsletter/digest",
  },
];

export default async function DevPanelPage() {
  return (
    <RequireDevLayout>
      {async () => {
        const supabase = await createClient();
        const countResults = await Promise.all(
          TABLES.map(async (table) => {
            const { count, error } = await supabase
              .from(table)
              .select(table === "app_settings" ? "key" : "id", { count: "exact", head: true });
            return { table, count: error ? null : count ?? 0, ok: !error };
          })
        );

        // Strictly boolean presence checks — never expose secret values.
        const envChecks = ENV_CHECK_KEYS.map((item) => ({
          ...item,
          configured: Boolean(process.env[item.key]?.trim()),
        }));
        const configuredCount = envChecks.filter((e) => e.configured).length;

        return (
          <div className="space-y-8">
            {/* Hero */}
            <Card className="border-cyan-200/80 dark:border-cyan-800/60 bg-gradient-to-br from-cyan-50/70 via-card to-card dark:from-cyan-950/30">
              <CardContent className="p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className="bg-cyan-700 text-white hover:bg-cyan-700">
                      <Terminal className="h-3 w-3" />
                      Level 6 · Separate Dev Panel
                    </Badge>
                    <Badge variant="outline">
                      {configuredCount}/{envChecks.length} Env Vars Configured
                    </Badge>
                  </div>
                  <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                    Developer System Control Panel
                  </h1>
                  <p className="text-sm text-muted-foreground max-w-2xl">
                    Dedicated developer console strictly restricted to the <code>dev</code> role.
                    Inspect live database row counts, RBAC hierarchy, environment readiness, and
                    Cloudflare cron schedules.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <Button asChild>
                    <Link href="/admin/users">
                      <Users className="h-4 w-4" />
                      Manage Users &amp; Roles
                    </Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link href="/admin/analytics">
                      <BarChart3 className="h-4 w-4" />
                      Analytics
                    </Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link href="/admin/settings/ai">
                      <Settings className="h-4 w-4" />
                      AI Settings
                    </Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link href="/admin">
                      Admin Panel
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Adaptive 3D Testing Toggle */}
            <PerformanceModeToggle />

            {/* Database Counts */}
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <Database className="h-4.5 w-4.5 text-cyan-600 dark:text-cyan-400" />
                <h2 className="font-display text-lg font-bold tracking-tight text-foreground">
                  Supabase Table Diagnostics
                </h2>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {countResults.map((row) => (
                  <Card key={row.table}>
                    <CardContent className="p-4 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-mono text-xs text-muted-foreground">
                          {row.table}
                        </p>
                        <p className="mt-1 font-display text-2xl font-bold tabular-nums text-foreground">
                          {row.count === null ? "—" : row.count}
                        </p>
                      </div>
                      {row.ok ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <XCircle className="h-4 w-4 shrink-0 text-destructive" />
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>

            {/* Env + Crons */}
            <div className="grid gap-6 lg:grid-cols-12">
              <Card className="lg:col-span-7">
                <CardHeader>
                  <CardTitle className="text-base">Environment Readiness</CardTitle>
                  <CardDescription>
                    Boolean status only — secret values are never exposed to the client.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  {envChecks.map((env) => (
                    <div
                      key={env.key}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-mono font-medium text-foreground">{env.key}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {env.scope} · {env.purpose}
                        </p>
                      </div>
                      <Badge variant={env.configured ? "success" : "warning"}>
                        {env.configured ? "Configured" : "Missing"}
                      </Badge>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card className="lg:col-span-5">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Clock className="h-4 w-4 text-primary" />
                    Cloudflare Cron Triggers
                  </CardTitle>
                  <CardDescription>Scheduled automation endpoints</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {CRON_SCHEDULES.map((cron) => (
                    <div
                      key={cron.expression}
                      className="rounded-xl border border-border bg-muted/30 p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-foreground">{cron.label}</p>
                        <code className="rounded bg-card px-2 py-0.5 text-[11px] font-mono border border-border">
                          {cron.expression}
                        </code>
                      </div>
                      <p className="text-xs text-muted-foreground">{cron.cadence}</p>
                      <p className="font-mono text-[11px] text-primary">POST {cron.endpoint}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>

            {/* RBAC Matrix */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Shield className="h-4 w-4 text-primary" />
                  6-Tier RBAC Redirect &amp; Access Matrix
                </CardTitle>
                <CardDescription>
                  Single unified login (`/login`) redirects each role strictly to its authorized dashboard.
                </CardDescription>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border text-muted-foreground">
                      <th className="py-2 pr-4 font-semibold">Level</th>
                      <th className="py-2 pr-4 font-semibold">Role</th>
                      <th className="py-2 pr-4 font-semibold">Post-Login Route</th>
                      <th className="py-2 font-semibold">Subscription Rule</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {ROLE_ORDER.map((r) => {
                      const def = ROLE_DEFINITIONS[r];
                      return (
                        <tr key={r}>
                          <td className="py-2.5 pr-4 font-mono font-semibold">L{def.level}</td>
                          <td className="py-2.5 pr-4">
                            <span
                              className={cn(
                                "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium",
                                def.badgeClass
                              )}
                            >
                              {def.id}
                            </span>
                          </td>
                          <td className="py-2.5 pr-4 font-mono text-primary">{def.homePath}</td>
                          <td className="py-2.5 text-muted-foreground">{def.subscriptionNote}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </div>
        );
      }}
    </RequireDevLayout>
  );
}
