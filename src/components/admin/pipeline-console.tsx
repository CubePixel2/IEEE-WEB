"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Sparkles,
  Play,
  Globe,
  Loader2,
  CheckCircle2,
  XCircle,
  Clock,
  Mail,
  Send,
  KeyRound,
  AlertCircle,
  Eye,
  Activity,
} from "lucide-react";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label, Separator } from "@/components/ui/controls";
import { LiveCollectorPanel } from "@/components/admin/live-collector-panel";
import { WhatsAppPanel } from "@/components/admin/whatsapp-panel";
import type { NewsletterLog, Opportunity, PipelineRun } from "@/types/database";

interface EnvStatusItem {
  name: string;
  purpose: string;
  configured: boolean;
  fallback: string;
}

interface PipelineConsoleProps {
  initialRuns: PipelineRun[];
  initialLogs: NewsletterLog[];
  recentOpportunities: Opportunity[];
  activeSourceCount: number;
  activeSubscriberCount: number;
  whatsappOptInCount: number;
  whatsappConfigured: boolean;
  envStatus: EnvStatusItem[];
}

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

function logStatusBadge(status: NewsletterLog["status"]) {
  if (status === "sent") {
    return <Badge variant="success">Sent</Badge>;
  }
  if (status === "simulated") {
    return <Badge variant="warning">Simulated</Badge>;
  }
  return <Badge variant="destructive">Failed</Badge>;
}

export function PipelineConsole({
  initialRuns,
  initialLogs,
  recentOpportunities,
  activeSourceCount,
  activeSubscriberCount,
  whatsappOptInCount,
  whatsappConfigured,
  envStatus,
}: PipelineConsoleProps) {
  const router = useRouter();
  const [runs, setRuns] = React.useState<PipelineRun[]>(initialRuns);
  const [logs, setLogs] = React.useState<NewsletterLog[]>(initialLogs);

  const [runningFull, setRunningFull] = React.useState(false);
  const [singleUrl, setSingleUrl] = React.useState("");
  const [runningUrl, setRunningUrl] = React.useState(false);
  const [lastPipelineResult, setLastPipelineResult] = React.useState<string | null>(null);

  const [testEmail, setTestEmail] = React.useState("");
  const [sendingDigest, setSendingDigest] = React.useState(false);
  const [simulatingDigest, setSimulatingDigest] = React.useState(false);
  const [lastDigestResult, setLastDigestResult] = React.useState<string | null>(null);

  const refreshHistory = () => {
    router.refresh();
  };

  const handleRunFullPipeline = async () => {
    setRunningFull(true);
    setLastPipelineResult(null);
    try {
      const res = await fetch("/api/pipeline/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || "Pipeline run failed");
      }

      const found = body.items_found ?? body.summary?.items_found ?? 0;
      const queued = body.items_queued ?? body.summary?.items_queued ?? 0;
      const dupes = body.duplicates_flagged ?? body.summary?.duplicates_flagged ?? 0;
      const scanned = body.sources_scanned ?? body.summary?.sources_scanned ?? activeSourceCount;
      const msg = `Scanned ${scanned} source(s): ${found} found, ${queued} queued, ${dupes} duplicate(s) flagged.`;
      setLastPipelineResult(msg);
      toast.success(msg);

      if (body.run && typeof body.run === "object") {
        setRuns((prev) => [body.run as PipelineRun, ...prev]);
      } else {
        setRuns((prev) => [
          {
            id: `temp-${Date.now()}`,
            trigger_type: "manual",
            status: "completed",
            sources_scanned: scanned,
            items_found: found,
            items_queued: queued,
            duplicates_flagged: dupes,
            error_message: null,
            started_by: null,
            started_at: new Date().toISOString(),
            completed_at: new Date().toISOString(),
          },
          ...prev,
        ]);
      }
      refreshHistory();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to run AI pipeline");
    } finally {
      setRunningFull(false);
    }
  };

  const handleScrapeUrl = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!singleUrl.trim()) {
      toast.error("Please enter a valid URL to scrape.");
      return;
    }

    setRunningUrl(true);
    setLastPipelineResult(null);
    try {
      const res = await fetch("/api/pipeline/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: singleUrl.trim() }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || "Single URL scrape failed");
      }

      const queued = body.items_queued ?? body.summary?.items_queued ?? 0;
      const found = body.items_found ?? body.summary?.items_found ?? 0;
      const dupes = body.duplicates_flagged ?? body.summary?.duplicates_flagged ?? 0;
      const msg = `Scraped URL: ${found} item(s) extracted, ${queued} queued, ${dupes} duplicate(s) flagged.`;
      setLastPipelineResult(msg);
      toast.success(msg);
      setSingleUrl("");

      if (body.run && typeof body.run === "object") {
        setRuns((prev) => [body.run as PipelineRun, ...prev]);
      } else {
        setRuns((prev) => [
          {
            id: `temp-url-${Date.now()}`,
            trigger_type: "single_url",
            status: "completed",
            sources_scanned: 1,
            items_found: found,
            items_queued: queued,
            duplicates_flagged: dupes,
            error_message: null,
            started_by: null,
            started_at: new Date().toISOString(),
            completed_at: new Date().toISOString(),
          },
          ...prev,
        ]);
      }
      refreshHistory();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not scrape URL");
    } finally {
      setRunningUrl(false);
    }
  };

  const handleDigest = async (dryRun: boolean) => {
    if (dryRun) {
      setSimulatingDigest(true);
    } else {
      setSendingDigest(true);
    }
    setLastDigestResult(null);

    try {
      const payload: { dryRun: boolean; testEmail?: string } = { dryRun };
      if (testEmail.trim()) {
        payload.testEmail = testEmail.trim();
      }

      const res = await fetch("/api/newsletter/digest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || "Digest request failed");
      }

      const recipientCount = body.recipientCount ?? body.recipient_count ?? (testEmail.trim() ? 1 : activeSubscriberCount);
      const status = (body.status ?? (dryRun ? "simulated" : "sent")) as NewsletterLog["status"];
      const msg =
        body.message ||
        (status === "simulated"
          ? `Digest simulated for ${recipientCount} recipient(s).`
          : `Digest sent to ${recipientCount} recipient(s).`);

      setLastDigestResult(msg);
      toast.success(msg);

      if (body.log && typeof body.log === "object") {
        setLogs((prev) => [body.log as NewsletterLog, ...prev]);
      } else {
        setLogs((prev) => [
          {
            id: `temp-log-${Date.now()}`,
            subject: body.subject ?? `IEEE Kerala Hub Weekly Digest (${formatDate(new Date().toISOString())})`,
            recipient_count: recipientCount,
            opportunity_ids: recentOpportunities.map((o) => o.id),
            status,
            error_message: null,
            sent_at: new Date().toISOString(),
          },
          ...prev,
        ]);
      }
      refreshHistory();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to dispatch digest");
    } finally {
      setSendingDigest(false);
      setSimulatingDigest(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          AI Pipeline &amp; Weekly Digest
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Run Firecrawl + Gemini extraction, inspect collection history, and dispatch weekly student email digests.
        </p>
      </div>

      {/* Live Realtime Monitor & Safe Auto-Collect */}
      <LiveCollectorPanel
        initialActiveSources={activeSourceCount}
        onNewRun={(run) => setRuns((prev) => [run, ...prev])}
      />

      {/* Controls Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              Full AI Collection Run
            </CardTitle>
            <CardDescription>
              Scan all {activeSourceCount} active data source(s), detect duplicates, and enqueue AI summaries for human verification.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              type="button"
              onClick={handleRunFullPipeline}
              disabled={runningFull || runningUrl}
              className="w-full sm:w-auto"
            >
              {runningFull ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Running pipeline...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  Run Full Pipeline Now
                </>
              )}
            </Button>
            {lastPipelineResult && (
              <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-200">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{lastPipelineResult}</span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Globe className="h-4 w-4 text-violet-600 dark:text-violet-400" />
              Scrape Single URL On Demand
            </CardTitle>
            <CardDescription>
              Extract and summarize a single IEEE announcement, scholarship page, or event link directly into the review queue.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleScrapeUrl} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="single-scrape-url">Target URL</Label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    id="single-scrape-url"
                    type="url"
                    required
                    placeholder="https://ieeekerala.org/announcement..."
                    value={singleUrl}
                    onChange={(e) => setSingleUrl(e.target.value)}
                    disabled={runningUrl || runningFull}
                    className="flex-1"
                  />
                  <Button type="submit" disabled={runningUrl || runningFull}>
                    {runningUrl ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Scraping...
                      </>
                    ) : (
                      "Scrape URL"
                    )}
                  </Button>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Pipeline Runs History */}
      <Card className="overflow-hidden">
        <CardHeader className="pb-4">
          <CardTitle className="text-base flex items-center gap-2">
            <Activity className="h-4 w-4 text-primary" />
            Pipeline Run History
          </CardTitle>
          <CardDescription>Audit log of manual, cron, and single-URL extraction runs.</CardDescription>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-y border-border bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-3">Trigger</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Sources</th>
                <th className="px-4 py-3">Found</th>
                <th className="px-4 py-3">Queued</th>
                <th className="px-4 py-3">Duplicates</th>
                <th className="px-4 py-3">Started</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {runs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-muted-foreground">
                    No pipeline runs recorded yet. Trigger your first run above.
                  </td>
                </tr>
              ) : (
                runs.map((run) => (
                  <tr key={run.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 font-medium capitalize text-foreground whitespace-nowrap">
                      {run.trigger_type.replace("_", " ")}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="space-y-1">
                        {runStatusBadge(run.status)}
                        {run.error_message && (
                          <p
                            className="text-[11px] text-destructive max-w-[200px] truncate"
                            title={run.error_message}
                          >
                            {run.error_message}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-muted-foreground">
                      {run.sources_scanned}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-muted-foreground">
                      {run.items_found}
                    </td>
                    <td className="px-4 py-3 tabular-nums font-medium text-foreground">
                      {run.items_queued}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-muted-foreground">
                      {run.duplicates_flagged}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">
                      {formatDate(run.started_at)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Separator />

      {/* Weekly Newsletter Digest Panel */}
      <div id="digest" className="space-y-6 scroll-mt-24">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Mail className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            Weekly Newsletter Digest
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Preview opportunities published in the last 7 days and send or simulate the Resend email digest to {activeSubscriberCount} active subscriber(s).
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Preview */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">
                Last 7 Days Preview ({recentOpportunities.length})
              </CardTitle>
              <CardDescription>
                Items that will be featured in the next weekly digest.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {recentOpportunities.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border py-8 px-4 text-center text-sm text-muted-foreground">
                  No opportunities published in the last 7 days yet.
                </div>
              ) : (
                <ul className="divide-y divide-border max-h-80 overflow-y-auto pr-1">
                  {recentOpportunities.map((opp) => (
                    <li key={opp.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                      <p className="text-sm font-medium text-foreground">{opp.title}</p>
                      <p className="text-xs text-muted-foreground line-clamp-2">{opp.summary}</p>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                        {opp.categories?.name && (
                          <Badge variant="outline" className="text-[10px]">
                            {opp.categories.name}
                          </Badge>
                        )}
                        {opp.deadline && <span>Deadline: {formatDate(opp.deadline)}</span>}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Send Controls */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Dispatch or Simulate Digest</CardTitle>
              <CardDescription>
                Send a test email to yourself, simulate a dry run, or dispatch to all active subscribers.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="digest-test-email">Optional Test Recipient Email</Label>
                <Input
                  id="digest-test-email"
                  type="email"
                  placeholder="you@ieeekerala.org (leave blank for all active)"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  disabled={sendingDigest || simulatingDigest}
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleDigest(true)}
                  disabled={sendingDigest || simulatingDigest}
                >
                  {simulatingDigest ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                  Simulate (Dry Run)
                </Button>
                <Button
                  type="button"
                  onClick={() => handleDigest(false)}
                  disabled={sendingDigest || simulatingDigest}
                >
                  {sendingDigest ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  {testEmail.trim() ? "Send Test Email" : "Send Digest Now"}
                </Button>
              </div>

              {lastDigestResult && (
                <div className="flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900 dark:border-sky-800/60 dark:bg-sky-950/60 dark:text-sky-200">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{lastDigestResult}</span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Newsletter Logs Table */}
        <WhatsAppPanel
          configured={whatsappConfigured}
          optInCount={whatsappOptInCount}
          onDispatched={refreshHistory}
        />

        <Card className="overflow-hidden">
          <CardHeader className="pb-4">
            <CardTitle className="text-base">Digest Dispatch Logs</CardTitle>
            <CardDescription>History of sent, simulated, and failed digest emails.</CardDescription>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-y border-border bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3">Subject</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Recipients</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Sent At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-sm text-muted-foreground">
                      No digest dispatches logged yet.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 font-medium text-foreground max-w-sm truncate">
                        {log.subject}
                        {log.error_message && (
                          <p className="text-[11px] font-normal text-destructive truncate">
                            {log.error_message}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">{logStatusBadge(log.status)}</td>
                      <td className="px-4 py-3 tabular-nums text-muted-foreground">
                        {log.recipient_count}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-muted-foreground">
                        {log.opportunity_ids.length}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">
                        {formatDate(log.sent_at)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* Environment Setup Reference */}
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-primary" />
            Live Integrations vs. Demo Fallback
          </CardTitle>
          <CardDescription>
            Status of server environment variables powering automated scraping, AI summarization, and email delivery. Values are never exposed to the browser.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {envStatus.map((env) => (
            <div
              key={env.name}
              className="rounded-xl border border-border bg-muted/30 p-3.5 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <code className="text-xs font-semibold text-foreground break-all">{env.name}</code>
                {env.configured ? (
                  <Badge variant="success" className="text-[10px] shrink-0">
                    <CheckCircle2 className="h-3 w-3" />
                    Live
                  </Badge>
                ) : (
                  <Badge variant="warning" className="text-[10px] shrink-0">
                    <AlertCircle className="h-3 w-3" />
                    Fallback
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground">{env.purpose}</p>
              {!env.configured && (
                <p className="text-[11px] text-amber-700 dark:text-amber-300">
                  Demo behavior: {env.fallback}
                </p>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
