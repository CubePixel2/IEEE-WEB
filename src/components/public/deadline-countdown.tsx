"use client";

import * as React from "react";
import { AlertTriangle, CalendarClock, Clock, History } from "lucide-react";
import {
  getDeadlineCountdown,
  type DeadlineCountdown,
} from "@/lib/deadline";
import { cn, formatDate } from "@/lib/utils";

function useLiveCountdown(
  deadline: string | null | undefined,
  tickMode: "adaptive" | "second"
): DeadlineCountdown {
  const [nowMs, setNowMs] = React.useState<number>(() => Date.now());

  const countdown = React.useMemo(
    () => getDeadlineCountdown(deadline, nowMs),
    [deadline, nowMs]
  );

  const isSubHour = countdown.remainingMs < 60 * 60 * 1000;

  React.useEffect(() => {
    if (countdown.status === "none" || countdown.status === "expired") {
      return;
    }

    // Sync immediately on mount so SSR/cached timestamps snap to client clock.
    const syncTimer = window.setTimeout(() => setNowMs(Date.now()), 0);
    const intervalMs =
      tickMode === "second" || isSubHour ? 1000 : 60 * 1000;

    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, intervalMs);

    return () => {
      window.clearTimeout(syncTimer);
      window.clearInterval(timer);
    };
  }, [countdown.status, isSubHour, tickMode]);

  return countdown;
}

function getBadgeToneClasses(c: DeadlineCountdown): string {
  if (c.status === "expired") {
    return "border-border/80 bg-muted/75 text-muted-foreground backdrop-blur-md";
  }
  if (c.isUrgent) {
    return "border-red-300/80 bg-gradient-to-r from-red-500/14 to-orange-500/12 text-red-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] backdrop-blur-md dark:border-red-400/35 dark:from-red-500/22 dark:to-orange-500/18 dark:text-red-300 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]";
  }
  if (c.status === "ending-soon") {
    return "border-amber-300/80 bg-amber-500/12 text-amber-800 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] backdrop-blur-md dark:border-amber-400/35 dark:bg-amber-500/16 dark:text-amber-300 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]";
  }
  return "border-emerald-300/75 bg-emerald-500/10 text-emerald-800 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] backdrop-blur-md dark:border-emerald-400/30 dark:bg-emerald-500/14 dark:text-emerald-300 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]";
}

export interface DeadlineBadgeProps {
  deadline: string | null | undefined;
  size?: "sm" | "md";
  className?: string;
}

/**
 * Clean Liquid Glass pill showing remaining time until an opportunity's deadline.
 * Automatically updates status (Upcoming / Ending Soon / Expired) and renders nothing
 * when no valid deadline is provided.
 */
export function DeadlineBadge({
  deadline,
  size = "sm",
  className,
}: DeadlineBadgeProps) {
  const countdown = useLiveCountdown(deadline, "adaptive");

  if (countdown.status === "none") return null;

  const isVeryUrgent =
    countdown.isUrgent && countdown.remainingMs < 24 * 60 * 60 * 1000;

  return (
    <span
      suppressHydrationWarning
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap tabular-nums",
        size === "md" ? "px-3 py-1 text-xs font-semibold" : "px-2.5 py-0.5 text-[11px]",
        getBadgeToneClasses(countdown),
        className
      )}
    >
      {isVeryUrgent ? (
        <span className="relative flex h-1.5 w-1.5 shrink-0" aria-hidden="true">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-red-600 dark:bg-red-400" />
        </span>
      ) : countdown.isUrgent ? (
        <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
      ) : countdown.status === "expired" ? (
        <History className="h-3 w-3 shrink-0" aria-hidden="true" />
      ) : (
        <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
      )}
      {countdown.label}
    </span>
  );
}

export interface DeadlineCountdownPanelProps {
  deadline: string | null | undefined;
  className?: string;
}

/**
 * Prominent live Liquid Glass countdown card for opportunity detail pages.
 * Highlights urgent deadlines (< 3 days) in red/orange and switches cleanly
 * to an Expired state once the deadline passes.
 */
export function DeadlineCountdownPanel({
  deadline,
  className,
}: DeadlineCountdownPanelProps) {
  const countdown = useLiveCountdown(deadline, "second");

  if (countdown.status === "none") return null;

  const isExpired = countdown.status === "expired";
  const isUrgent = countdown.isUrgent;
  const isEndingSoon = countdown.status === "ending-soon" && !isUrgent;

  const accentBarClass = isExpired
    ? "from-slate-400 to-slate-500"
    : isUrgent
      ? "from-red-500 via-orange-500 to-amber-400"
      : isEndingSoon
        ? "from-amber-400 to-yellow-400"
        : "from-[#00629B] via-sky-400 to-emerald-400";

  const iconWrapClass = isExpired
    ? "bg-muted text-muted-foreground"
    : isUrgent
      ? "bg-gradient-to-br from-red-500/20 to-orange-500/20 text-red-600 dark:text-red-300"
      : isEndingSoon
        ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
        : "bg-emerald-500/14 text-emerald-700 dark:text-emerald-300";

  const tileClass = isUrgent
    ? "border-red-300/60 bg-white/70 text-red-900 dark:border-red-400/25 dark:bg-red-950/35 dark:text-red-100"
    : isEndingSoon
      ? "border-amber-300/60 bg-white/70 text-amber-950 dark:border-amber-400/25 dark:bg-amber-950/30 dark:text-amber-100"
      : "border-white/75 bg-white/65 text-foreground dark:border-sky-300/20 dark:bg-[#0d1f38]/65 dark:text-foreground";

  const units = [
    { label: "Days", value: String(countdown.days).padStart(2, "0") },
    { label: "Hours", value: String(countdown.hours).padStart(2, "0") },
    { label: "Mins", value: String(countdown.minutes).padStart(2, "0") },
    { label: "Secs", value: String(countdown.seconds).padStart(2, "0") },
  ];

  return (
    <section
      aria-label="Application deadline countdown"
      className={cn(
        "liquid-glass-card relative w-full min-w-0 overflow-hidden rounded-2xl p-4 sm:p-5",
        isUrgent && "border-red-300/75 dark:border-red-400/35",
        isEndingSoon && "border-amber-300/70 dark:border-amber-400/30",
        className
      )}
    >
      {/* Top gradient status strip */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r",
          accentBarClass
        )}
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3 min-w-0">
          <div
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
              iconWrapClass
            )}
          >
            {isExpired ? (
              <History className="h-5 w-5" aria-hidden="true" />
            ) : isUrgent ? (
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            ) : (
              <CalendarClock className="h-5 w-5" aria-hidden="true" />
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                suppressHydrationWarning
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                  getBadgeToneClasses(countdown)
                )}
              >
                {countdown.statusLabel}
              </span>
              {isUrgent && (
                <span className="text-[11px] font-semibold text-red-600 dark:text-red-300">
                  Apply soon
                </span>
              )}
            </div>
            <p
              suppressHydrationWarning
              className="mt-1 font-display text-lg font-bold leading-tight text-foreground sm:text-xl"
            >
              {isExpired ? "Applications Closed" : countdown.label}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Deadline: <span className="font-medium text-foreground">{formatDate(deadline, "long")}</span> (IST)
            </p>
          </div>
        </div>

        {/* Live 4-tile countdown grid (hidden cleanly when expired) */}
        {!isExpired && (
          <div
            suppressHydrationWarning
            className="grid w-full min-w-0 grid-cols-4 gap-1.5 sm:w-auto sm:shrink-0 sm:gap-2.5"
          >
            {units.map((unit) => (
              <div
                key={unit.label}
                className={cn(
                  "flex min-w-0 flex-col items-center justify-center rounded-xl border px-1.5 py-2 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] sm:min-w-[62px] sm:px-2.5",
                  tileClass
                )}
              >
                <span
                  suppressHydrationWarning
                  className="font-display text-lg font-extrabold leading-none tabular-nums sm:text-xl"
                >
                  {unit.value}
                </span>
                <span className="mt-1 text-[10px] font-semibold uppercase tracking-wide opacity-70">
                  {unit.label}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
