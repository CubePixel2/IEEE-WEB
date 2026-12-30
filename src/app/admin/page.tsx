import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  ClipboardCheck,
  Globe,
  Users,
  Sparkles,
  Mail,
  Plus,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  Activity,
} from "lucide-react";
import { getStaffSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getInstinctSettings } from "@/lib/instinct/settings";
import { RequireStaffLayout } from "@/components/admin/require-staff-layout";
import { InstinctAssistant } from "@/components/ai/instinct-assistant";
import { PerformanceModeToggle } from "@/components/admin/performance-mode-toggle";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";
import {
  CATEGORY_STYLE_MAP,
  type NewsletterLog,
  type Opportunity,
  type PipelineRun,
  type VerificationQueueItem,
} from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Overview",
};

function runStatusBadge(status: PipelineRun["status"]) {
  if (status === "completed") {
    return (
      <Badge variant="success">
        <CheckCircle2 className="h-3 w-3" />
        Completed
      </Badge>
    );
  }
  if (status === "failed") {
    return (
      <Badge variant="destructive">
        <XCircle className="h-3 w-3" />
        Failed
      </Badge>
    );
  }
  return (
    <Badge variant="warning">
      <Clock className="h-3 w-3" />
      Running
    </Badge>
  );
}

function digestStatusBadge(status: NewsletterLog["status"]) {
  if (status === "sent") {
    return <Badge variant="success">Sent</Badge>;
  }
  if (status === "simulated") {
    return <Badge variant="warning">Simulated</Badge>;
  }
  return <Badge variant="destructive">Failed</Badge>;
}

function oppStatusBadge(status: Opportunity["status"]) {
  switch (status) {
    case "published":
      return <Badge variant="success">Published</Badge>;
    case "pending":
      return <Badge variant="warning">Pending</Badge>;
    case "rejected":
      return <Badge variant="destructive">Rejected</Badge>;
    default:
      return <Badge variant="secondary">Draft</Badge>;
  }
}

export default async function AdminOverviewPage() {
  const session = await getStaffSession();
  if (!session) {
    return <RequireStaffLayout>{null}</RequireStaffLayout>;
  }

  const supabase = await createClient();

  const [
    publishedOppsRes,
    pendingQueueCountRes,
    subscribersCountRes,
    activeSourcesCountRes,
    pendingPreviewRes,
    recentOppsRes,
    pipelineRunsRes,
    newsletterLogsRes,
    instinctSettings,
  ] = await Promise.all([
    supabase
      .from("opportunities")
      .select("id", { count: "exact", head: true })
      .eq("status", "published"),
    supabase
      .from("verification_queue")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
    supabase
      .from("subscribers")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true),
    supabase
      .from("data_sources")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true),
    supabase
      .from("verification_queue")
      .select("*, categories(id, name, slug, color)")
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("opportunities")
      .select("*, categories(id, name, slug, color, icon)")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("pipeline_runs")
      .select("*")
      .order("started_at", { ascending: false })
      .limit(4),
    supabase
      .from("newsletter_logs")
      .select("*")
      .order("sent_at", { ascending: false })
      .limit(3),
    getInstinctSettings(),
  ]);

  const stats = [
    {
      label: "Published Opportunities",
      value: publishedOppsRes.count ?? 0,
      href: "/admin/opportunities",
      icon: Briefcase,
      tone: "text-primary bg-primary/10",
      helper: "Live on the student hub",
    },
    {
      label: "Pending Reviews",
      value: pendingQueueCountRes.count ?? 0,
      href: "/admin/verification",
      icon: ClipboardCheck,
      tone: "text-amber-700 bg-amber-100 dark:text-amber-300 dark:bg-amber-950/70",
      helper: "Awaiting human verification",
    },
    {
      label: "Active Subscribers",
      value: subscribersCountRes.count ?? 0,
      href: "/admin/subscribers",
      icon: Users,
      tone: "text-emerald-700 bg-emerald-100 dark:text-emerald-300 dark:bg-emerald-950/70",
      helper: "Receiving weekly digests",
    },
    {
      label: "Active Data Sources",
      value: activeSourcesCountRes.count ?? 0,
      href: "/admin/sources",
      icon: Globe,
      tone: "text-violet-700 bg-violet-100 dark:text-violet-300 dark:bg-violet-950/70",
      helper: "Monitored by AI pipeline",
    },
  ];

  const pendingItems = (pendingPreviewRes.data ?? []) as VerificationQueueItem[];
  const recentOpps = (recentOppsRes.data ?? []) as Opportunity[];
  const pipelineRuns = (pipelineRunsRes.data ?? []) as PipelineRun[];
  const newsletterLogs = (newsletterLogsRes.data ?? []) as NewsletterLog[];

  return (
    <RequireStaffLayout>
      <div className="space-y-6">
        {/* Welcome Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Dashboard Overview
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Monitor AI-collected opportunities, verify pending items, and manage weekly digests.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/pipeline">
                <Sparkles className="h-4 w-4" />
                Run AI Pipeline
              </Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/admin/opportunities?new=1">
                <Plus className="h-4 w-4" />
                Add Opportunity
              </Link>
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <Link key={stat.label} href={stat.href} className="group block">
                <Card className="h-full transition-all hover:border-primary/40 hover:shadow-sm">
                  <CardContent className="p-5 flex items-start justify-between gap-4">
                    <div className="space-y-1.5 min-w-0">
                      <p className="text-xs font-medium text-muted-foreground">{stat.label}</p>
                      <p className="font-display text-3xl font-bold tracking-tight tabular-nums text-foreground">
                        {stat.value}
                      </p>
                      <p className="text-xs text-muted-foreground">{stat.helper}</p>
                    </div>
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${stat.tone}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>

        {/* Quick Actions */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base">Quick Actions</CardTitle>
            <CardDescription>Jump straight into common editorial workflows.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Link
              href="/admin/verification"
              className="flex items-center gap-3 rounded-xl border border-border p-3.5 transition-colors hover:bg-secondary/70"
            >
              <ClipboardCheck className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">Review Queue</p>
                <p className="text-xs text-muted-foreground truncate">
                  {pendingQueueCountRes.count ?? 0} pending
                </p>
              </div>
            </Link>
            <Link
              href="/admin/opportunities"
              className="flex items-center gap-3 rounded-xl border border-border p-3.5 transition-colors hover:bg-secondary/70"
            >
              <Briefcase className="h-5 w-5 text-primary shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">Manage Listings</p>
                <p className="text-xs text-muted-foreground truncate">Create, edit &amp; feature</p>
              </div>
            </Link>
            <Link
              href="/admin/sources"
              className="flex items-center gap-3 rounded-xl border border-border p-3.5 transition-colors hover:bg-secondary/70"
            >
              <Globe className="h-5 w-5 text-violet-600 dark:text-violet-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">Data Sources</p>
                <p className="text-xs text-muted-foreground truncate">Add or scrape feeds</p>
              </div>
            </Link>
            <Link
              href="/admin/pipeline"
              className="flex items-center gap-3 rounded-xl border border-border p-3.5 transition-colors hover:bg-secondary/70"
            >
              <Mail className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">Weekly Digest</p>
                <p className="text-xs text-muted-foreground truncate">Preview or send email</p>
              </div>
            </Link>
          </CardContent>
        </Card>

        {/* Verification Preview & Recent Opportunities */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Pending Queue Preview */}
          <Card className="flex flex-col">
            <CardHeader className="flex-row items-center justify-between gap-4 pb-4">
              <div>
                <CardTitle className="text-base">Pending Verification Queue</CardTitle>
                <CardDescription>AI-extracted items waiting for editorial review.</CardDescription>
              </div>
              <Button asChild variant="ghost" size="sm" className="shrink-0">
                <Link href="/admin/verification">
                  View all
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent className="flex-1">
              {pendingItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-10 px-4 text-center">
                  <CheckCircle2 className="h-8 w-8 text-emerald-500 mb-2" />
                  <p className="text-sm font-medium text-foreground">Queue is all clear</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    No pending items require verification right now.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {pendingItems.map((item) => {
                    const slug = item.categories?.slug ?? "";
                    const style = CATEGORY_STYLE_MAP[slug];
                    return (
                      <div key={item.id} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href="/admin/verification"
                            className="text-sm font-medium text-foreground hover:text-primary line-clamp-1"
                          >
                            {item.title}
                          </Link>
                          {item.is_duplicate && (
                            <Badge variant="warning" className="shrink-0">
                              <AlertTriangle className="h-3 w-3" />
                              Duplicate
                            </Badge>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          {item.categories && (
                            <span
                              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${
                                style?.badgeBg ?? "bg-secondary"
                              } ${style?.badgeText ?? "text-secondary-foreground"}`}
                            >
                              {item.categories.name}
                            </span>
                          )}
                          {item.ai_confidence !== null && (
                            <span>AI {Math.round(item.ai_confidence * 100)}%</span>
                          )}
                          <span>•</span>
                          <span>{formatDate(item.created_at)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Opportunities */}
          <Card className="flex flex-col">
            <CardHeader className="flex-row items-center justify-between gap-4 pb-4">
              <div>
                <CardTitle className="text-base">Recent Opportunities</CardTitle>
                <CardDescription>Latest entries created or published on the hub.</CardDescription>
              </div>
              <Button asChild variant="ghost" size="sm" className="shrink-0">
                <Link href="/admin/opportunities">
                  Manage
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent className="flex-1">
              {recentOpps.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-10 px-4 text-center">
                  <Briefcase className="h-8 w-8 text-muted-foreground mb-2" />
                  <p className="text-sm font-medium text-foreground">No opportunities yet</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Add your first opportunity or approve items from the queue.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {recentOpps.map((opp) => (
                    <div key={opp.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <p className="text-sm font-medium text-foreground truncate">{opp.title}</p>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <span className="truncate max-w-[160px]">
                            {opp.categories?.name ?? "Uncategorized"}
                          </span>
                          <span>•</span>
                          <span>{formatDate(opp.deadline ?? opp.created_at)}</span>
                        </div>
                      </div>
                      <div className="shrink-0">{oppStatusBadge(opp.status)}</div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Pipeline Runs & Newsletter Digest Status */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader className="flex-row items-center justify-between gap-4 pb-4">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <Activity className="h-4 w-4 text-primary" />
                  Latest AI Pipeline Runs
                </CardTitle>
                <CardDescription>Recent Firecrawl + Gemini extraction activity.</CardDescription>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link href="/admin/pipeline">
                  Console
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {pipelineRuns.length === 0 ? (
                <p className="text-sm text-muted-foreground py-6 text-center rounded-xl border border-dashed border-border">
                  No pipeline runs recorded yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {pipelineRuns.map((run) => (
                    <div
                      key={run.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium capitalize text-foreground">
                            {run.trigger_type.replace("_", " ")} run
                          </span>
                          {runStatusBadge(run.status)}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {run.sources_scanned} sources • {run.items_found} found •{" "}
                          {run.items_queued} queued • {run.duplicates_flagged} dupes
                        </p>
                      </div>
                      <span className="text-xs text-muted-foreground shrink-0">
                        {formatDate(run.started_at)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between gap-4 pb-4">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <Mail className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  Newsletter Digest Status
                </CardTitle>
                <CardDescription>Recent weekly email digest dispatches.</CardDescription>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link href="/admin/pipeline#digest">
                  Manage
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {newsletterLogs.length === 0 ? (
                <p className="text-sm text-muted-foreground py-6 text-center rounded-xl border border-dashed border-border">
                  No weekly digests have been sent or simulated yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {newsletterLogs.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-start justify-between gap-3 rounded-xl border border-border p-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{log.subject}</p>
                        <p className="text-xs text-muted-foreground">
                          {log.recipient_count} recipients • {log.opportunity_ids.length} items •{" "}
                          {formatDate(log.sent_at)}
                        </p>
                      </div>
                      <div className="shrink-0">{digestStatusBadge(log.status)}</div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Adaptive 3D Performance Mode Testing Toggle */}
        <PerformanceModeToggle compact />

        {/* Instinct AI Assistant Panel (Admin / Dev scope) */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Sparkles className="h-4 w-4 text-primary" />
                Instinct AI Assistant ({session.profile.role.toUpperCase()} Scope)
              </CardTitle>
              <CardDescription>
                Full management insights across posts, pending queue, users, subscriptions, and newsletters.
              </CardDescription>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/settings/ai">
                AI Settings
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            <InstinctAssistant
              variant="panel"
              roleScope={session.profile.role}
              settings={instinctSettings}
            />
          </CardContent>
        </Card>
      </div>
    </RequireStaffLayout>
  );
}
