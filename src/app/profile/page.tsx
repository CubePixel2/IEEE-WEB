import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  Bookmark,
  Building2,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  IdCard,
  Mail,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
} from "lucide-react";
import { getCurrentUserSession } from "@/lib/auth";
import { getCategories } from "@/lib/data";
import { getRecommendedOpportunities } from "@/lib/recommendations";
import { evaluateSubscription, ROLE_DEFINITIONS } from "@/lib/rbac";
import { createClient } from "@/lib/supabase/server";
import { cn, formatDate } from "@/lib/utils";
import {
  CATEGORY_STYLE_MAP,
  type EmailAlertLog,
} from "@/types/database";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import {
  NotificationSettingsForm,
  RecentEmailAlertsCard,
} from "@/components/public/notification-settings-form";
import { OpportunityCard } from "@/components/public/opportunity-card";
import { DeadlineBadge } from "@/components/public/deadline-countdown";
import { CategoryIcon } from "@/components/category-icon";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My Profile | IEEE Kerala Hub",
  robots: { index: false, follow: false },
};

export default async function ProfilePage() {
  const session = await getCurrentUserSession();
  if (!session) {
    redirect("/login?next=/profile");
  }

  const profile = session.profile;
  const roleDef = ROLE_DEFINITIONS[profile.role];
  const subscription = evaluateSubscription({
    role: profile.role,
    college: profile.college,
    execomVerified: profile.execom_verified,
    subscriptionStatus: profile.subscription_status,
    subscriptionExpiresAt: profile.subscription_expires_at,
  });

  const isSubscriptionActive = subscription.hasAccess;

  const supabase = await createClient();
  const [categories, bookmarksCountRes, recentBookmarksRes, logsRes, recommendations] =
    await Promise.all([
      getCategories(),
      supabase
        .from("bookmarks")
        .select("id", { count: "exact", head: true })
        .eq("user_id", session.userId),
      supabase
        .from("bookmarks")
        .select(
          "id, created_at, opportunities(id, title, slug, deadline, category_id, status, categories(id, name, slug, color, icon))"
        )
        .eq("user_id", session.userId)
        .order("created_at", { ascending: false })
        .limit(3),
      supabase
        .from("email_alert_logs")
        .select("*")
        .eq("user_id", session.userId)
        .order("sent_at", { ascending: false })
        .limit(5),
      getRecommendedOpportunities({ limit: 4 }),
    ]);

  const savedCount = bookmarksCountRes.count ?? 0;
  interface SavedPreviewCategory {
    id: string;
    name: string;
    slug: string;
    color: string;
    icon: string;
  }
  interface SavedPreviewOpportunity {
    id: string;
    title: string;
    slug: string;
    deadline: string | null;
    category_id: string;
    status: string;
    categories: SavedPreviewCategory | SavedPreviewCategory[] | null;
  }
  const rawSaved = (recentBookmarksRes.data ?? []) as unknown as Array<{
    id: string;
    created_at: string;
    opportunities: SavedPreviewOpportunity | SavedPreviewOpportunity[] | null;
  }>;
  const recentSaved = rawSaved
    .map((row) =>
      Array.isArray(row.opportunities)
        ? row.opportunities[0]
        : row.opportunities
    )
    .filter((o): o is SavedPreviewOpportunity => Boolean(o && o.status === "published"))
    .map((opp) => ({
      ...opp,
      category: Array.isArray(opp.categories)
        ? opp.categories[0] ?? null
        : opp.categories,
    }));

  const recentLogs = (logsRes.data ?? []) as EmailAlertLog[];
  const displayName = (profile.full_name || "").trim() || session.email.split("@")[0] || "Member";
  const alertsOn = Boolean(profile.email_alerts_enabled);

  // Clean non-confidential subscription summary for the user's own profile.
  const subscriptionSummary = subscription.isFree
    ? `${roleDef.label} access is included with your account.`
    : isSubscriptionActive
      ? profile.subscription_expires_at
        ? `Valid until ${formatDate(profile.subscription_expires_at, "long")}.`
        : "Your full access pass is currently active."
      : profile.subscription_status === "pending"
        ? "Your payment verification is currently pending review."
        : profile.subscription_status === "expired"
          ? "Your previous pass has expired. Renew to unlock full opportunity details."
          : "Activate a plan to unlock full opportunity descriptions and official links.";

  const accountDetails = [
    {
      label: "Full Name",
      value: displayName,
      icon: UserIcon,
    },
    {
      label: "Email Address",
      value: session.email,
      icon: Mail,
    },
    {
      label: "Member Type / Role",
      value: roleDef.label,
      icon: ShieldCheck,
    },
    {
      label: "College / Institution",
      value: profile.college?.trim() || "Not provided",
      icon: Building2,
      muted: !profile.college?.trim(),
    },
    {
      label: "IEEE Membership ID",
      value: profile.ieee_member_id?.trim() || "Not provided",
      icon: IdCard,
      muted: !profile.ieee_member_id?.trim(),
    },
    ...(profile.execom_position?.trim()
      ? [
          {
            label: "Position",
            value: profile.execom_position.trim(),
            icon: Sparkles,
            muted: false,
          },
        ]
      : []),
    {
      label: "Member Since",
      value: formatDate(profile.created_at, "long"),
      icon: CalendarDays,
    },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main
        id="main-content"
        className="bg-liquid-atmosphere flex-1 px-4 pt-24 pb-24 sm:px-6 sm:pt-28 lg:px-8"
      >
        <div className="mx-auto max-w-6xl space-y-6 sm:space-y-8">
          {/* Profile Overview Hero Card */}
          <section className="liquid-glass-card relative overflow-hidden rounded-3xl p-5 sm:p-8">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#00629B] via-sky-400 to-emerald-400"
            />

            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#00629B] to-sky-500 font-display text-2xl font-extrabold uppercase text-white shadow-lg shadow-[#00629B]/25 sm:h-20 sm:w-20 sm:text-3xl dark:from-sky-400 dark:to-emerald-400 dark:text-[#051324]">
                  {displayName.slice(0, 1)}
                </div>

                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                        roleDef.badgeClass
                      )}
                    >
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      {roleDef.label}
                    </span>

                    <Badge
                      variant={isSubscriptionActive ? "success" : "warning"}
                      className="text-xs"
                    >
                      {isSubscriptionActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>

                  <h1 className="truncate font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                    {displayName}
                  </h1>
                  <p className="truncate text-sm text-muted-foreground">
                    {session.email}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Button
                  asChild
                  variant="outline"
                  className="liquid-glass-panel"
                >
                  <Link href="/saved">
                    <Bookmark className="h-4 w-4 text-primary" />
                    Saved ({savedCount})
                  </Link>
                </Button>
                <Button
                  asChild
                  className="bg-[#00629B] text-white hover:bg-[#004f7c] dark:bg-sky-500 dark:text-[#051324] dark:hover:bg-sky-400"
                >
                  <Link href="/subscription">
                    <CreditCard className="h-4 w-4" />
                    {isSubscriptionActive ? "Manage Subscription" : "Activate Plan"}
                  </Link>
                </Button>
              </div>
            </div>

            {/* Quick Summary Strip */}
            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-border/70 pt-5 sm:grid-cols-3">
              <div className="rounded-2xl border border-border/60 bg-white/45 px-4 py-3 backdrop-blur-xs dark:bg-[#0d1f38]/45">
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  Saved Items
                </p>
                <p className="mt-1 font-display text-xl font-bold tabular-nums text-foreground">
                  {savedCount}
                </p>
              </div>
              <div className="rounded-2xl border border-border/60 bg-white/45 px-4 py-3 backdrop-blur-xs dark:bg-[#0d1f38]/45">
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  Email Alerts
                </p>
                <p className="mt-1 font-display text-xl font-bold text-foreground">
                  {alertsOn ? "On" : "Off"}
                </p>
              </div>
              <div className="col-span-2 rounded-2xl border border-border/60 bg-white/45 px-4 py-3 backdrop-blur-xs sm:col-span-1 dark:bg-[#0d1f38]/45">
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  Member Since
                </p>
                <p className="mt-1 truncate font-display text-base font-bold text-foreground sm:text-lg">
                  {formatDate(profile.created_at, "short")}
                </p>
              </div>
            </div>
          </section>

          {/* Balanced 2-Column Grid + Full-Width Recent Email Alerts */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Row 1 Left: Saved Opportunities Preview */}
            <section className="liquid-glass-card flex flex-col justify-between rounded-3xl p-5 sm:p-6 space-y-4 lg:col-span-7">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary/12 text-primary">
                      <Bookmark className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h2 className="font-display text-lg font-bold text-foreground">
                        Saved Opportunities
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Quick access to opportunities you bookmarked.
                      </p>
                    </div>
                  </div>
                  <Button asChild variant="ghost" size="sm" className="shrink-0">
                    <Link href="/saved">
                      View all
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>

                {recentSaved.length > 0 ? (
                  <div className="space-y-2.5">
                    {recentSaved.map((opp) => {
                      const catStyle =
                        (opp.category?.slug &&
                          CATEGORY_STYLE_MAP[opp.category.slug]) ||
                        CATEGORY_STYLE_MAP["ieee-pes-updates"];
                      return (
                        <Link
                          key={opp.id}
                          href={`/opportunities/${opp.slug}`}
                          className="group flex flex-col gap-2 rounded-2xl border border-border/70 bg-white/55 p-3.5 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:bg-white/80 dark:bg-[#0d1f38]/50 dark:hover:bg-[#102744]/75"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium",
                                catStyle.badgeBg,
                                catStyle.badgeText,
                                catStyle.ring
                              )}
                            >
                              <CategoryIcon
                                name={opp.category?.icon}
                                className="h-3 w-3"
                              />
                              {catStyle.shortLabel}
                            </span>
                            <DeadlineBadge deadline={opp.deadline} />
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate font-display text-sm font-semibold text-foreground group-hover:text-primary">
                              {opp.title}
                            </p>
                            <ArrowRight
                              className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                              aria-hidden="true"
                            />
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-border/80 bg-white/30 px-4 py-8 text-center dark:bg-[#0d1f38]/25">
                    <Bookmark
                      className="h-8 w-8 text-muted-foreground/60"
                      aria-hidden="true"
                    />
                    <p className="mt-2.5 text-sm font-semibold text-foreground">
                      No saved opportunities yet
                    </p>
                    <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                      Bookmark scholarships, events, and updates to track them here and get expiring-soon alerts.
                    </p>
                    <Button asChild size="sm" variant="outline" className="mt-4">
                      <Link href="/opportunities">
                        Explore Opportunities
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </div>
                )}
            </section>

            {/* Row 1 Right: Subscription Details */}
            <section className="liquid-glass-card flex flex-col justify-between rounded-3xl p-5 sm:p-6 space-y-4 lg:col-span-5">
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl",
                          isSubscriptionActive
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                        )}
                      >
                        {isSubscriptionActive ? (
                          <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                        ) : (
                          <CreditCard className="h-5 w-5" aria-hidden="true" />
                        )}
                      </div>
                      <div>
                        <h2 className="font-display text-lg font-bold text-foreground">
                          Subscription
                        </h2>
                        <p className="text-xs text-muted-foreground">
                          Access status &amp; plan details
                        </p>
                      </div>
                    </div>
                    <Badge variant={isSubscriptionActive ? "success" : "warning"}>
                      {isSubscriptionActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>

                  <div className="rounded-2xl border border-border/70 bg-white/50 p-4 text-sm dark:bg-[#0d1f38]/50 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-muted-foreground">Plan Status</span>
                      <span className="font-semibold text-foreground">
                        {subscription.statusLabel}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-muted-foreground">Member Type</span>
                      <span className="font-semibold text-foreground">
                        {roleDef.label}
                      </span>
                    </div>
                    {profile.subscription_expires_at && !subscription.isFree && (
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-muted-foreground">Valid Until</span>
                        <span className="font-semibold text-foreground">
                          {formatDate(profile.subscription_expires_at, "long")}
                        </span>
                      </div>
                    )}
                    <p className="border-t border-border/60 pt-2.5 text-xs leading-relaxed text-muted-foreground">
                      {subscriptionSummary}
                    </p>
                  </div>
                </div>

                <Button
                  asChild
                  className={cn(
                    "w-full",
                    isSubscriptionActive
                      ? "bg-[#00629B] text-white hover:bg-[#004f7c] dark:bg-sky-500 dark:text-[#051324] dark:hover:bg-sky-400"
                      : "bg-gradient-to-r from-[#00629B] to-sky-500 text-white hover:opacity-95"
                  )}
                >
                  <Link href="/subscription">
                    <CreditCard className="h-4 w-4" />
                    {isSubscriptionActive ? "Manage Subscription" : "View Subscription Plans"}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
            </section>

            {/* Row 2 Left: Notification Preferences */}
            <div id="notifications" className="scroll-mt-24 lg:col-span-7">
              <NotificationSettingsForm
                initialEnabled={alertsOn}
                initialExpiringEnabled={
                  profile.email_alert_expiring_enabled !== false
                }
                initialCategoryIds={profile.email_alert_categories ?? []}
                userEmail={session.email}
                categories={categories}
                recentLogs={recentLogs}
                showLogs={false}
              />
            </div>

            {/* Row 2 Right: Account Information */}
            <section className="liquid-glass-card flex h-full flex-col rounded-3xl p-5 sm:p-6 space-y-4 lg:col-span-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-sky-500/12 text-primary">
                    <UserIcon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="font-display text-lg font-bold text-foreground">
                      Account Information
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Your registered profile details
                    </p>
                  </div>
                </div>

                <dl className="divide-y divide-border/70">
                  {accountDetails.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.label}
                        className="flex items-start gap-3 py-3 first:pt-1 last:pb-1"
                      >
                        <Icon
                          className="mt-0.5 h-4 w-4 shrink-0 text-primary/80"
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1">
                          <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                            {item.label}
                          </dt>
                          <dd
                            className={cn(
                              "mt-0.5 text-sm font-medium break-words",
                              item.muted
                                ? "italic text-muted-foreground"
                                : "text-foreground"
                            )}
                          >
                            {item.value}
                          </dd>
                        </div>
                      </div>
                    );
                  })}
                </dl>
            </section>

            {/* Row 3 Full Width: Recent Email Alerts */}
            <div className="lg:col-span-12">
              <RecentEmailAlertsCard recentLogs={recentLogs} />
            </div>
          </div>

          {/* Recommended for You (Compact Profile Strip) */}
          {recommendations.items.length > 0 && (
            <section className="space-y-5 pt-2">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    {recommendations.eyebrow}
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-foreground">
                    {recommendations.heading}
                  </h2>
                </div>
                <Button asChild variant="outline" size="sm" className="w-fit">
                  <Link href={recommendations.viewAllHref}>
                    {recommendations.viewAllLabel}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
              <div className="grid gap-5 md:grid-cols-2">
                {recommendations.items.map((opp) => (
                  <OpportunityCard key={opp.id} opportunity={opp} />
                ))}
              </div>
            </section>
          )}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
