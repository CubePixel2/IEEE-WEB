"use client";

import * as React from "react";
import Link from "next/link";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  BarChart3,
  Bell,
  Bookmark,
  Briefcase,
  Eye,
  Mail,
  PieChart as PieChartIcon,
  TrendingUp,
  UserPlus,
  Users,
} from "lucide-react";
import type { AnalyticsSnapshot } from "@/lib/analytics";
import { cn, formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

function useIsDarkMode(): boolean {
  const [isDark, setIsDark] = React.useState(false);

  React.useEffect(() => {
    const check = () =>
      setIsDark(document.documentElement.classList.contains("dark"));
    check();
    const obs = new MutationObserver(check);
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => obs.disconnect();
  }, []);

  return isDark;
}

const CHART_PALETTE = [
  "#00629B",
  "#14b8a6",
  "#f59e0b",
  "#8b5cf6",
  "#f43f5e",
  "#0ea5e9",
];

function ActivityIcon({ type }: { type: "opportunity" | "user" | "newsletter" | "alert" }) {
  if (type === "opportunity") {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-[#00629B] dark:text-sky-300">
        <Briefcase className="h-4 w-4" aria-hidden="true" />
      </span>
    );
  }
  if (type === "user") {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
        <UserPlus className="h-4 w-4" aria-hidden="true" />
      </span>
    );
  }
  if (type === "newsletter") {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-700 dark:text-violet-300">
        <Mail className="h-4 w-4" aria-hidden="true" />
      </span>
    );
  }
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300">
      <Bell className="h-4 w-4" aria-hidden="true" />
    </span>
  );
}

export function AnalyticsDashboard({ data }: { data: AnalyticsSnapshot }) {
  const isDark = useIsDarkMode();
  const [catChartType, setCatChartType] = React.useState<"bar" | "pie">("bar");
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const gridStroke = isDark ? "rgba(148,163,184,0.14)" : "rgba(15,23,42,0.08)";
  const axisTickColor = isDark ? "#94a3b8" : "#475569";
  const tooltipStyle: React.CSSProperties = {
    backgroundColor: isDark ? "rgba(13,26,45,0.92)" : "rgba(255,255,255,0.94)",
    border: isDark
      ? "1px solid rgba(125,211,252,0.28)"
      : "1px solid rgba(0,98,155,0.18)",
    borderRadius: "12px",
    fontSize: "12px",
    color: isDark ? "#f1f5f9" : "#0f172a",
    boxShadow: "0 14px 32px -12px rgba(2,8,20,0.35)",
    backdropFilter: "blur(12px)",
  };

  const kpis = [
    {
      label: "Published Opportunities",
      value: data.overview.publishedOpportunities.toLocaleString("en-IN"),
      helper:
        data.overview.draftOrPendingOpportunities > 0
          ? `${data.overview.draftOrPendingOpportunities} draft / pending`
          : "All live on the hub",
      icon: Briefcase,
      tone: "bg-sky-500/14 text-[#00629B] dark:text-sky-300",
    },
    {
      label: "Total Users",
      value: data.overview.totalUsers.toLocaleString("en-IN"),
      helper: `+${data.overview.newUsersLast30Days} in last 30 days`,
      icon: Users,
      tone: "bg-emerald-500/14 text-emerald-700 dark:text-emerald-300",
    },
    {
      label: "Active Subscribers",
      value: data.overview.activeSubscribers.toLocaleString("en-IN"),
      helper: `${data.overview.totalSubscribers} total recorded`,
      icon: Mail,
      tone: "bg-violet-500/14 text-violet-700 dark:text-violet-300",
    },
    {
      label: "Total Bookmarks",
      value:
        data.overview.bookmarksAvailable && data.overview.totalBookmarks !== null
          ? data.overview.totalBookmarks.toLocaleString("en-IN")
          : "—",
      helper: data.overview.bookmarksAvailable
        ? "Saved across all members"
        : "Service key required",
      icon: Bookmark,
      tone: "bg-amber-500/14 text-amber-700 dark:text-amber-300",
    },
    {
      label: "Newsletter Reach",
      value: data.newsletter.totalRecipientsReached.toLocaleString("en-IN"),
      helper: `${data.newsletter.sentDigests} sent · ${data.newsletter.emailAlertsSent} alerts`,
      icon: TrendingUp,
      tone: "bg-rose-500/14 text-rose-700 dark:text-rose-300",
    },
  ];

  const categoryChartData = data.opportunitiesByCategory.map((c, i) => ({
    ...c,
    shortName: c.name.length > 18 ? `${c.name.slice(0, 16)}…` : c.name,
    fill: c.color || CHART_PALETTE[i % CHART_PALETTE.length],
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Admin &amp; Dev Insights
          </p>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Analytics Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Live growth, category distribution, engagement, and recent platform activity.
          </p>
        </div>
        <Badge variant="outline" className="w-fit gap-1.5">
          <Activity className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          Real-time snapshot
        </Badge>
      </div>

      {/* Liquid Glass KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="liquid-glass-card glow-border relative overflow-hidden rounded-2xl p-5 transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1.5">
                  <p className="text-xs font-medium text-muted-foreground">
                    {kpi.label}
                  </p>
                  <p className="font-display text-2xl font-extrabold tracking-tight tabular-nums text-foreground sm:text-3xl">
                    {kpi.value}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {kpi.helper}
                  </p>
                </div>
                <span
                  className={cn(
                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                    kpi.tone
                  )}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* New Users Over Last 30 Days */}
        <section className="liquid-glass-card rounded-3xl p-5 sm:p-6 lg:col-span-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-foreground">
                New Users (Last 30 Days)
              </h2>
              <p className="text-xs text-muted-foreground">
                Daily account registrations over the past month
              </p>
            </div>
            <Badge variant="success">+{data.overview.newUsersLast30Days} joined</Badge>
          </div>

          <div className="h-64 w-full min-w-0">
            {mounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={data.newUsersByDay}
                  margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="usersGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="5%"
                        stopColor={isDark ? "#38bdf8" : "#00629B"}
                        stopOpacity={0.38}
                      />
                      <stop
                        offset="95%"
                        stopColor={isDark ? "#38bdf8" : "#00629B"}
                        stopOpacity={0.02}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: axisTickColor }}
                    tickLine={false}
                    axisLine={false}
                    interval={4}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: axisTickColor }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Area
                    type="monotone"
                    dataKey="count"
                    name="New Users"
                    stroke={isDark ? "#38bdf8" : "#00629B"}
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#usersGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full w-full animate-pulse rounded-2xl bg-muted/50" />
            )}
          </div>
        </section>

        {/* Opportunities by Category (Bar / Pie Toggle) */}
        <section className="liquid-glass-card rounded-3xl p-5 sm:p-6 lg:col-span-5">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-foreground">
                Opportunities by Category
              </h2>
              <p className="text-xs text-muted-foreground">
                Published items distribution
              </p>
            </div>
            <div className="inline-flex rounded-xl border border-border bg-muted/50 p-0.5">
              <button
                type="button"
                onClick={() => setCatChartType("bar")}
                aria-label="Show bar chart"
                className={cn(
                  "rounded-lg p-1.5 transition-colors cursor-pointer",
                  catChartType === "bar"
                    ? "bg-card text-primary shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <BarChart3 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setCatChartType("pie")}
                aria-label="Show pie chart"
                className={cn(
                  "rounded-lg p-1.5 transition-colors cursor-pointer",
                  catChartType === "pie"
                    ? "bg-card text-primary shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <PieChartIcon className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="h-64 w-full min-w-0">
            {mounted ? (
              catChartType === "bar" ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={categoryChartData}
                    margin={{ top: 8, right: 8, left: -24, bottom: 16 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                    <XAxis
                      dataKey="shortName"
                      tick={{ fontSize: 10, fill: axisTickColor }}
                      tickLine={false}
                      axisLine={false}
                      interval={0}
                      angle={-18}
                      textAnchor="end"
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: axisTickColor }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="count" name="Published" radius={[8, 8, 0, 0]}>
                      {categoryChartData.map((entry) => (
                        <Cell key={entry.id} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryChartData}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={86}
                      paddingAngle={3}
                    >
                      {categoryChartData.map((entry) => (
                        <Cell key={entry.id} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              )
            ) : (
              <div className="h-full w-full animate-pulse rounded-2xl bg-muted/50" />
            )}
          </div>
        </section>
      </div>

      {/* Newsletter & Email Alert Delivery Stats */}
      <section className="liquid-glass-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-foreground">
              Newsletter &amp; Email Alert Delivery
            </h2>
            <p className="text-xs text-muted-foreground">
              Open &amp; click tracking requires provider webhook events (not configured yet) — showing real delivery logs.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-border/70 bg-white/45 px-3.5 py-2.5 dark:bg-[#0d1f38]/45">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                Digests Sent
              </p>
              <p className="mt-0.5 font-display text-lg font-bold tabular-nums text-foreground">
                {data.newsletter.sentDigests}
              </p>
            </div>
            <div className="rounded-xl border border-border/70 bg-white/45 px-3.5 py-2.5 dark:bg-[#0d1f38]/45">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                Simulated
              </p>
              <p className="mt-0.5 font-display text-lg font-bold tabular-nums text-foreground">
                {data.newsletter.simulatedDigests + data.newsletter.emailAlertsSimulated}
              </p>
            </div>
            <div className="rounded-xl border border-border/70 bg-white/45 px-3.5 py-2.5 dark:bg-[#0d1f38]/45">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                Alerts Sent
              </p>
              <p className="mt-0.5 font-display text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                {data.newsletter.emailAlertsSent}
              </p>
            </div>
            <div className="rounded-xl border border-border/70 bg-white/45 px-3.5 py-2.5 dark:bg-[#0d1f38]/45">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                Alerts Failed
              </p>
              <p className="mt-0.5 font-display text-lg font-bold tabular-nums text-destructive">
                {data.newsletter.emailAlertsFailed}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Most Viewed & Most Saved */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="liquid-glass-card rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-foreground">
              <Eye className="h-4 w-4 text-primary" aria-hidden="true" />
              Most Viewed Opportunities
            </h2>
            <span className="text-xs text-muted-foreground">Top {data.mostViewed.length}</span>
          </div>

          {data.mostViewed.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border py-8 text-center text-xs text-muted-foreground">
              No published opportunities yet.
            </p>
          ) : (
            <ul className="divide-y divide-border/70">
              {data.mostViewed.map((item, idx) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-[11px] font-bold tabular-nums text-muted-foreground">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <Link
                        href={`/opportunities/${item.slug}`}
                        className="block truncate text-sm font-semibold text-foreground hover:text-primary"
                      >
                        {item.title}
                      </Link>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {item.categoryName}
                      </p>
                    </div>
                  </div>
                  <Badge variant="secondary" className="shrink-0 tabular-nums">
                    <Eye className="h-3 w-3" />
                    {item.viewCount}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="liquid-glass-card rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-foreground">
              <Bookmark className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              Most Saved Opportunities
            </h2>
            <span className="text-xs text-muted-foreground">Top {data.mostSaved.length}</span>
          </div>

          {!data.overview.bookmarksAvailable ? (
            <p className="rounded-2xl border border-dashed border-border py-8 text-center text-xs text-muted-foreground">
              Server key is required to aggregate saved bookmarks across users.
            </p>
          ) : data.mostSaved.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border py-8 text-center text-xs text-muted-foreground">
              No bookmarks recorded yet.
            </p>
          ) : (
            <ul className="divide-y divide-border/70">
              {data.mostSaved.map((item, idx) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-[11px] font-bold tabular-nums text-muted-foreground">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <Link
                        href={`/opportunities/${item.slug}`}
                        className="block truncate text-sm font-semibold text-foreground hover:text-primary"
                      >
                        {item.title}
                      </Link>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {item.categoryName}
                      </p>
                    </div>
                  </div>
                  <Badge variant="warning" className="shrink-0 tabular-nums">
                    <Bookmark className="h-3 w-3" />
                    {item.bookmarkCount}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Recent Activity Feed */}
      <section className="liquid-glass-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-foreground">
            <Activity className="h-4 w-4 text-primary" aria-hidden="true" />
            Recent Activity Feed
          </h2>
          <span className="text-xs text-muted-foreground">Latest {data.recentActivity.length} events</span>
        </div>

        {data.recentActivity.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border py-8 text-center text-xs text-muted-foreground">
            No recent activity recorded yet.
          </p>
        ) : (
          <ul className="divide-y divide-border/70">
            {data.recentActivity.map((event) => (
              <li
                key={event.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <ActivityIcon type={event.type} />
                  <div className="min-w-0">
                    {event.href ? (
                      <Link
                        href={event.href}
                        className="block truncate text-sm font-medium text-foreground hover:text-primary"
                      >
                        {event.title}
                      </Link>
                    ) : (
                      <p className="truncate text-sm font-medium text-foreground">
                        {event.title}
                      </p>
                    )}
                    <p className="truncate text-xs text-muted-foreground">
                      {event.subtitle}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 text-[11px] text-muted-foreground">
                  {formatDate(event.timestamp, "short")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
