"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Pause,
  Play,
  Radio,
  ShieldAlert,
  Timer,
  Zap,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/controls";
import type { PipelineRun } from "@/types/database";

interface LiveCollectorPanelProps {
  initialActiveSources: number;
  onNewRun?: (run: PipelineRun) => void;
}

interface LiveEvent {
  id: string;
  time: string;
  type: "realtime" | "scrape" | "error" | "info";
  message: string;
}

const INTERVAL_OPTIONS = [
  { label: "Every 12 hours (recommended)", seconds: 43200 },
  { label: "Every 1 hour", seconds: 3600 },
  { label: "Every 15 min", seconds: 900 },
  { label: "Every 5 min", seconds: 300 },
  { label: "Every 1 min (fast test)", seconds: 60 },
] as const;

const CREDIT_CAP_OPTIONS = [5, 10, 25, 50] as const;

function formatClock(date: Date): string {
  return date.toLocaleTimeString("en-IN", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function formatCountdown(seconds: number): string {
  const s = Math.max(0, seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) {
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

export function LiveCollectorPanel({
  initialActiveSources,
  onNewRun,
}: LiveCollectorPanelProps) {
  const router = useRouter();
  const [realtimeStatus, setRealtimeStatus] = React.useState<"connecting" | "connected" | "offline">("connecting");
  const [clock, setClock] = React.useState<string>("--:--:--");
  const [tickPulse, setTickPulse] = React.useState(false);

  const [activeSources, setActiveSources] = React.useState(initialActiveSources);
  const [pendingQueue, setPendingQueue] = React.useState<number | null>(null);
  const [publishedCount, setPublishedCount] = React.useState<number | null>(null);

  const [autoEnabled, setAutoEnabled] = React.useState(false);
  const [intervalSec, setIntervalSec] = React.useState<number>(43200);
  const [maxRuns, setMaxRuns] = React.useState<number>(10);
  const [runsCompleted, setRunsCompleted] = React.useState(0);
  const [countdown, setCountdown] = React.useState<number>(43200);
  const [collectingNow, setCollectingNow] = React.useState(false);

  const [events, setEvents] = React.useState<LiveEvent[]>([]);
  const inFlightRef = React.useRef(false);

  const pushEvent = React.useCallback((type: LiveEvent["type"], message: string) => {
    setEvents((prev) =>
      [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          time: formatClock(new Date()),
          type,
          message,
        },
        ...prev,
      ].slice(0, 12)
    );
  }, []);

  const fetchSnapshot = React.useCallback(async () => {
    try {
      const res = await fetch("/api/pipeline/status", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setActiveSources(data.activeSources ?? 0);
      setPendingQueue(data.pendingQueue ?? 0);
      setPublishedCount(data.publishedCount ?? 0);
    } catch {
      // ignore transient network blip
    }
  }, []);

  const runCollectionCycle = React.useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setCollectingNow(true);
    pushEvent("scrape", `Starting live collection across ${activeSources} active source(s)...`);

    try {
      const res = await fetch("/api/pipeline/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trigger: "manual" }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || `Collection failed (${res.status})`);
      }

      const found = body.items_found ?? body.summary?.items_found ?? 0;
      const queued = body.items_queued ?? body.summary?.items_queued ?? 0;
      const dupes = body.duplicates_flagged ?? body.summary?.duplicates_flagged ?? 0;

      setRunsCompleted((prev) => prev + 1);
      pushEvent("scrape", `Completed: ${found} found, ${queued} queued, ${dupes} duplicate(s).`);

      if (body.run && onNewRun) {
        onNewRun(body.run as PipelineRun);
      }

      await fetchSnapshot();
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Collection cycle error";
      pushEvent("error", msg);
      toast.error(msg);
    } finally {
      inFlightRef.current = false;
      setCollectingNow(false);
    }
  }, [activeSources, fetchSnapshot, onNewRun, pushEvent, router]);

  // Initial snapshot + Supabase Realtime subscription (instant push updates!)
  React.useEffect(() => {
    setClock(formatClock(new Date()));
    void fetchSnapshot();

    const supabase = createClient();
    const channel = supabase
      .channel("live-collection-monitor")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "pipeline_runs" },
        (payload) => {
          const row = payload.new as Partial<PipelineRun> | null;
          pushEvent(
            "realtime",
            `pipeline_runs ${payload.eventType}: status=${row?.status ?? "updated"} (queued: ${row?.items_queued ?? 0})`
          );
          void fetchSnapshot();
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "verification_queue" },
        (payload) => {
          const row = payload.new as { title?: string; is_duplicate?: boolean } | null;
          pushEvent(
            "realtime",
            `New queue item${row?.is_duplicate ? " [DUPLICATE]" : ""}: ${row?.title ?? "Untitled"}`
          );
          void fetchSnapshot();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "opportunities" },
        () => {
          pushEvent("realtime", "opportunities table updated — live counts refreshed.");
          void fetchSnapshot();
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          setRealtimeStatus("connected");
          pushEvent("info", "Connected to Supabase Realtime stream.");
        } else if (status === "CLOSED" || status === "CHANNEL_ERROR") {
          setRealtimeStatus("offline");
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [fetchSnapshot, pushEvent]);

  // 1-second live heartbeat & countdown ticker
  React.useEffect(() => {
    const id = window.setInterval(() => {
      setClock(formatClock(new Date()));
      setTickPulse((p) => !p);

      if (autoEnabled && !inFlightRef.current) {
        setCountdown((prev) => {
          if (prev <= 1) {
            if (runsCompleted >= maxRuns) {
              setAutoEnabled(false);
              pushEvent("info", `Auto-collect paused after reaching safety cap (${maxRuns} runs).`);
              toast.info(`Auto-collect paused after ${maxRuns} runs (credit guard).`);
              return intervalSec;
            }
            void runCollectionCycle();
            return intervalSec;
          }
          return prev - 1;
        });
      }
    }, 1000);

    return () => window.clearInterval(id);
  }, [autoEnabled, intervalSec, maxRuns, pushEvent, runCollectionCycle, runsCompleted]);

  const handleToggleAuto = () => {
    if (autoEnabled) {
      setAutoEnabled(false);
      pushEvent("info", "Auto-collection loop stopped.");
      return;
    }
    setRunsCompleted(0);
    setCountdown(intervalSec);
    setAutoEnabled(true);
    pushEvent("info", `Auto-collection started (${intervalSec}s interval, cap: ${maxRuns} runs).`);
    toast.success(
      `Live auto-collection enabled (every ${
        intervalSec >= 3600 ? `${intervalSec / 3600} hr` : `${intervalSec / 60} min`
      }).`
    );
  };

  return (
    <Card className="border-primary/25 shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-base">
              <Radio
                className={cn(
                  "h-4.5 w-4.5",
                  realtimeStatus === "connected"
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-amber-600 dark:text-amber-400"
                )}
              />
              Live Collection Stream (1s Heartbeat + Realtime Push)
            </CardTitle>
            <CardDescription>
              Database changes stream instantly via Supabase Realtime; external scraping runs on a rate-limit-safe schedule.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant={
                realtimeStatus === "connected"
                  ? "success"
                  : realtimeStatus === "offline"
                  ? "destructive"
                  : "warning"
              }
              className="gap-1.5 font-mono text-[11px]"
            >
              <span
                className={cn(
                  "h-2 w-2 rounded-full transition-opacity duration-300",
                  realtimeStatus === "connected" ? "bg-emerald-500" : "bg-amber-500",
                  tickPulse ? "opacity-100" : "opacity-40"
                )}
              />
              {realtimeStatus === "connected" ? "LIVE" : realtimeStatus.toUpperCase()} · {clock}
            </Badge>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {/* Credit / Rate-Limit Safety Notice */}
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50/70 p-3 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <p className="leading-relaxed">
            <strong>Why external scraping isn&apos;t 1 req/sec:</strong> Scraping {activeSources} sites every second consumes{" "}
            <strong>{(activeSources * 86400).toLocaleString()} Firecrawl credits/day</strong> and triggers IP bans (HTTP 429).
            Your <strong>live monitor ticks every 1 second</strong> via Supabase Realtime while auto-collection uses a safe interval + credit cap.
          </p>
        </div>

        {/* Live Counters */}
        <div className="grid gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-border bg-muted/30 p-3">
            <p className="text-[11px] font-medium text-muted-foreground">Active Sources</p>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums">{activeSources}</p>
          </div>
          <div className="rounded-xl border border-border bg-muted/30 p-3">
            <p className="text-[11px] font-medium text-muted-foreground">Pending Review</p>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums text-amber-700 dark:text-amber-400">
              {pendingQueue ?? "—"}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-muted/30 p-3">
            <p className="text-[11px] font-medium text-muted-foreground">Published Live</p>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
              {publishedCount ?? "—"}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-muted/30 p-3">
            <p className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
              <Timer className="h-3 w-3" />
              Next Collect
            </p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-primary">
              {collectingNow ? "RUN" : autoEnabled ? formatCountdown(countdown) : "Paused"}
            </p>
          </div>
        </div>

        {/* Controls */}
        <div className="grid gap-4 rounded-xl border border-border bg-card p-4 sm:grid-cols-12 sm:items-end">
          <div className="space-y-1.5 sm:col-span-4">
            <Label htmlFor="live-interval">Auto-Collect Interval</Label>
            <select
              id="live-interval"
              value={intervalSec}
              disabled={autoEnabled}
              onChange={(e) => {
                const val = Number(e.target.value);
                setIntervalSec(val);
                setCountdown(val);
              }}
              className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
            >
              {INTERVAL_OPTIONS.map((opt) => (
                <option key={opt.seconds} value={opt.seconds}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5 sm:col-span-3">
            <Label htmlFor="live-cap">Safety Cap (Runs)</Label>
            <select
              id="live-cap"
              value={maxRuns}
              disabled={autoEnabled}
              onChange={(e) => setMaxRuns(Number(e.target.value))}
              className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
            >
              {CREDIT_CAP_OPTIONS.map((cap) => (
                <option key={cap} value={cap}>
                  Stop after {cap} runs
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-2 sm:col-span-5 sm:justify-end">
            <Button
              type="button"
              variant={autoEnabled ? "destructive" : "default"}
              onClick={handleToggleAuto}
              className="gap-2"
            >
              {autoEnabled ? (
                <>
                  <Pause className="h-4 w-4" />
                  Stop Auto ({runsCompleted}/{maxRuns})
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  Start Auto-Collect
                </>
              )}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={collectingNow}
              onClick={() => void runCollectionCycle()}
              className="gap-2"
            >
              {collectingNow ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Zap className="h-4 w-4 text-primary" />
              )}
              Collect Now
            </Button>
          </div>
        </div>

        {/* Live Event Log */}
        <div className="rounded-xl border border-border bg-slate-950 p-3.5 text-xs font-mono text-slate-200">
          <div className="mb-2 flex items-center justify-between text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Activity className="h-3.5 w-3.5 text-emerald-400" />
              Live Event Feed
            </span>
            <span>{events.length} event(s)</span>
          </div>
          {events.length === 0 ? (
            <p className="text-slate-500">Listening for live collection &amp; database events…</p>
          ) : (
            <div className="max-h-40 space-y-1.5 overflow-y-auto pr-1">
              {events.map((evt) => (
                <div key={evt.id} className="flex items-start gap-2 leading-snug">
                  <span className="shrink-0 text-slate-500">[{evt.time}]</span>
                  {evt.type === "error" ? (
                    <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-rose-400" />
                  ) : evt.type === "realtime" ? (
                    <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-emerald-400" />
                  ) : (
                    <Zap className="mt-0.5 h-3 w-3 shrink-0 text-sky-400" />
                  )}
                  <span
                    className={cn(
                      evt.type === "error"
                        ? "text-rose-300"
                        : evt.type === "realtime"
                        ? "text-emerald-300"
                        : "text-slate-200"
                    )}
                  >
                    {evt.message}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
