import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { Category, NewsletterLog, Opportunity } from "@/types/database";

export interface CategoryStat {
  id: string;
  name: string;
  slug: string;
  count: number;
  color: string;
}

export interface DailyUserStat {
  date: string;
  label: string;
  count: number;
}

export interface TopOpportunityStat {
  id: string;
  title: string;
  slug: string;
  categoryName: string;
  categoryColor: string;
  viewCount: number;
  bookmarkCount: number;
  publishedAt: string | null;
}

export interface ActivityFeedItem {
  id: string;
  type: "opportunity" | "user" | "newsletter" | "alert";
  title: string;
  subtitle: string;
  timestamp: string;
  href?: string;
}

export interface AnalyticsSnapshot {
  overview: {
    publishedOpportunities: number;
    draftOrPendingOpportunities: number;
    totalUsers: number;
    newUsersLast30Days: number;
    activeSubscribers: number;
    totalSubscribers: number;
    totalBookmarks: number | null;
    bookmarksAvailable: boolean;
  };
  newsletter: {
    totalDigests: number;
    sentDigests: number;
    simulatedDigests: number;
    totalRecipientsReached: number;
    emailAlertsSent: number;
    emailAlertsSimulated: number;
    emailAlertsFailed: number;
    openClickTrackingConfigured: boolean;
  };
  opportunitiesByCategory: CategoryStat[];
  newUsersByDay: DailyUserStat[];
  mostViewed: TopOpportunityStat[];
  mostSaved: TopOpportunityStat[];
  recentActivity: ActivityFeedItem[];
}

function getIsoDayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function formatShortDay(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(parsed);
}

export async function getAdminAnalytics(): Promise<AnalyticsSnapshot> {
  const supabase = await createClient();
  const adminSupabase = createAdminClient();
  const client = adminSupabase ?? supabase;

  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 29 * 24 * 60 * 60 * 1000);
  thirtyDaysAgo.setUTCHours(0, 0, 0, 0);
  const thirtyDaysAgoIso = thirtyDaysAgo.toISOString();

  const [
    publishedCountRes,
    pendingOrDraftCountRes,
    totalUsersRes,
    activeSubscribersRes,
    totalSubscribersRes,
    categoriesRes,
    publishedOppsRes,
    recentUsersRes,
    newsletterLogsRes,
    alertLogsRes,
  ] = await Promise.all([
    client
      .from("opportunities")
      .select("id", { count: "exact", head: true })
      .eq("status", "published"),
    client
      .from("opportunities")
      .select("id", { count: "exact", head: true })
      .in("status", ["draft", "pending"]),
    client.from("users").select("id", { count: "exact", head: true }),
    client
      .from("subscribers")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true),
    client.from("subscribers").select("id", { count: "exact", head: true }),
    client
      .from("categories")
      .select("id, name, slug, color, display_order")
      .order("display_order", { ascending: true }),
    client
      .from("opportunities")
      .select("id, title, slug, category_id, view_count, published_at, categories(id, name, slug, color, icon)")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(500),
    client
      .from("users")
      .select("id, full_name, email, college, created_at")
      .order("created_at", { ascending: false })
      .limit(200),
    client
      .from("newsletter_logs")
      .select("id, subject, recipient_count, status, sent_at")
      .order("sent_at", { ascending: false })
      .limit(100),
    client
      .from("email_alert_logs")
      .select("id, alert_type, subject, status, sent_at")
      .order("sent_at", { ascending: false })
      .limit(200),
  ]);

  // Cross-user bookmarks require the service-role client due to strict owner-only RLS.
  let totalBookmarks: number | null = null;
  const bookmarkCountMap = new Map<string, number>();
  const bookmarksAvailable = Boolean(adminSupabase);

  if (adminSupabase) {
    const [bmCountRes, bmRowsRes] = await Promise.all([
      adminSupabase.from("bookmarks").select("id", { count: "exact", head: true }),
      adminSupabase.from("bookmarks").select("opportunity_id").limit(5000),
    ]);
    totalBookmarks = bmCountRes.count ?? 0;
    for (const row of (bmRowsRes.data ?? []) as Array<{ opportunity_id: string }>) {
      bookmarkCountMap.set(
        row.opportunity_id,
        (bookmarkCountMap.get(row.opportunity_id) ?? 0) + 1
      );
    }
  }

  const categories = (categoriesRes.data ?? []) as Array<
    Pick<Category, "id" | "name" | "slug" | "color" | "display_order">
  >;
  const publishedOpps = (publishedOppsRes.data ?? []) as unknown as Array<
    Pick<Opportunity, "id" | "title" | "slug" | "category_id" | "view_count" | "published_at"> & {
      categories: Pick<Category, "id" | "name" | "slug" | "color" | "icon"> | Pick<Category, "id" | "name" | "slug" | "color" | "icon">[] | null;
    }
  >;

  // Category distribution
  const catCountMap = new Map<string, number>();
  for (const opp of publishedOpps) {
    catCountMap.set(opp.category_id, (catCountMap.get(opp.category_id) ?? 0) + 1);
  }
  const opportunitiesByCategory: CategoryStat[] = categories.map((cat) => ({
    id: cat.id,
    name: cat.name,
    slug: cat.slug,
    count: catCountMap.get(cat.id) ?? 0,
    color: cat.color || "#00629B",
  }));

  // 30-day user signup series
  const dailyMap = new Map<string, number>();
  for (let i = 0; i < 30; i++) {
    const d = new Date(thirtyDaysAgo.getTime() + i * 24 * 60 * 60 * 1000);
    dailyMap.set(getIsoDayKey(d), 0);
  }

  const recentUsers = (recentUsersRes.data ?? []) as Array<{
    id: string;
    full_name: string | null;
    email: string;
    college: string | null;
    created_at: string;
  }>;

  let newUsersLast30Days = 0;
  for (const u of recentUsers) {
    if (u.created_at >= thirtyDaysAgoIso) {
      const key = u.created_at.slice(0, 10);
      if (dailyMap.has(key)) {
        dailyMap.set(key, (dailyMap.get(key) ?? 0) + 1);
        newUsersLast30Days += 1;
      }
    }
  }

  const newUsersByDay: DailyUserStat[] = Array.from(dailyMap.entries()).map(
    ([date, count]) => ({
      date,
      label: formatShortDay(date),
      count,
    })
  );

  // Top Opportunities (Most Viewed & Most Saved)
  const normalizedOpps: TopOpportunityStat[] = publishedOpps.map((opp) => {
    const cat = Array.isArray(opp.categories) ? opp.categories[0] : opp.categories;
    return {
      id: opp.id,
      title: opp.title,
      slug: opp.slug,
      categoryName: cat?.name ?? "General",
      categoryColor: cat?.color ?? "#00629B",
      viewCount: opp.view_count ?? 0,
      bookmarkCount: bookmarkCountMap.get(opp.id) ?? 0,
      publishedAt: opp.published_at,
    };
  });

  const mostViewed = [...normalizedOpps]
    .sort((a, b) => b.viewCount - a.viewCount)
    .slice(0, 6);

  const mostSaved = [...normalizedOpps]
    .filter((o) => o.bookmarkCount > 0)
    .sort((a, b) => b.bookmarkCount - a.bookmarkCount)
    .slice(0, 6);

  // Newsletter & Email Alert Stats
  const newsletterLogs = (newsletterLogsRes.data ?? []) as Array<
    Pick<NewsletterLog, "id" | "subject" | "recipient_count" | "status" | "sent_at">
  >;
  const sentDigests = newsletterLogs.filter((l) => l.status === "sent");
  const simulatedDigests = newsletterLogs.filter((l) => l.status === "simulated");
  const totalRecipientsReached = sentDigests.reduce(
    (sum, l) => sum + (l.recipient_count ?? 0),
    0
  );

  const alertLogs = (alertLogsRes.data ?? []) as Array<{
    id: string;
    alert_type: "new_opportunity" | "expiring_soon";
    subject: string;
    status: "sent" | "simulated" | "failed";
    sent_at: string;
  }>;
  const emailAlertsSent = alertLogs.filter((a) => a.status === "sent").length;
  const emailAlertsSimulated = alertLogs.filter((a) => a.status === "simulated").length;
  const emailAlertsFailed = alertLogs.filter((a) => a.status === "failed").length;

  // Merged Recent Activity Feed
  const activity: ActivityFeedItem[] = [];

  for (const opp of normalizedOpps.slice(0, 5)) {
    if (opp.publishedAt) {
      activity.push({
        id: `opp-${opp.id}`,
        type: "opportunity",
        title: opp.title,
        subtitle: `Published in ${opp.categoryName}`,
        timestamp: opp.publishedAt,
        href: `/opportunities/${opp.slug}`,
      });
    }
  }

  for (const u of recentUsers.slice(0, 5)) {
    activity.push({
      id: `user-${u.id}`,
      type: "user",
      title: (u.full_name || "").trim() || u.email.split("@")[0] || "New member",
      subtitle: u.college?.trim() ? `Joined from ${u.college.trim()}` : "New account registered",
      timestamp: u.created_at,
      href: "/admin/users",
    });
  }

  for (const nl of newsletterLogs.slice(0, 3)) {
    activity.push({
      id: `nl-${nl.id}`,
      type: "newsletter",
      title: nl.subject,
      subtitle: `${nl.status === "sent" ? "Sent" : nl.status === "simulated" ? "Simulated" : "Failed"} · ${nl.recipient_count} recipients`,
      timestamp: nl.sent_at,
      href: "/admin/pipeline#digest",
    });
  }

  for (const al of alertLogs.slice(0, 3)) {
    activity.push({
      id: `al-${al.id}`,
      type: "alert",
      title: al.subject,
      subtitle: `${al.alert_type === "expiring_soon" ? "Expiring reminder" : "New opportunity alert"} · ${al.status}`,
      timestamp: al.sent_at,
    });
  }

  activity.sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));

  return {
    overview: {
      publishedOpportunities: publishedCountRes.count ?? publishedOpps.length,
      draftOrPendingOpportunities: pendingOrDraftCountRes.count ?? 0,
      totalUsers: totalUsersRes.count ?? recentUsers.length,
      newUsersLast30Days,
      activeSubscribers: activeSubscribersRes.count ?? 0,
      totalSubscribers: totalSubscribersRes.count ?? 0,
      totalBookmarks,
      bookmarksAvailable,
    },
    newsletter: {
      totalDigests: newsletterLogs.length,
      sentDigests: sentDigests.length,
      simulatedDigests: simulatedDigests.length,
      totalRecipientsReached,
      emailAlertsSent,
      emailAlertsSimulated,
      emailAlertsFailed,
      openClickTrackingConfigured: false,
    },
    opportunitiesByCategory,
    newUsersByDay,
    mostViewed,
    mostSaved,
    recentActivity: activity.slice(0, 12),
  };
}
