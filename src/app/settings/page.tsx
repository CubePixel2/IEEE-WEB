import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Settings } from "lucide-react";
import { getCurrentUserSession } from "@/lib/auth";
import { getCategories } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import type { EmailAlertLog } from "@/types/database";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { NotificationSettingsForm } from "@/components/public/notification-settings-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Settings & Email Alerts | IEEE Kerala Hub",
  robots: { index: false, follow: false },
};

export default async function SettingsPage() {
  const session = await getCurrentUserSession();
  if (!session) {
    redirect("/login?next=/settings");
  }

  const supabase = await createClient();
  const [categories, logsRes] = await Promise.all([
    getCategories(),
    supabase
      .from("email_alert_logs")
      .select("*")
      .eq("user_id", session.userId)
      .order("sent_at", { ascending: false })
      .limit(5),
  ]);

  const recentLogs = (logsRes.data ?? []) as EmailAlertLog[];

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main
        id="main-content"
        className="bg-liquid-atmosphere flex-1 px-4 pt-24 pb-24 sm:px-6 sm:pt-28 lg:px-8"
      >
        <div className="mx-auto max-w-3xl space-y-6">
          {/* Header */}
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full liquid-glass px-3.5 py-1 text-xs font-semibold text-primary">
              <Settings className="h-3.5 w-3.5" aria-hidden="true" />
              Account Preferences
            </div>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              Settings &amp; Email Alerts
            </h1>
            <p className="text-sm text-muted-foreground sm:text-base">
              Control which opportunity updates and deadline reminders reach your inbox.
            </p>
          </div>

          {/* Account Summary */}
          <div className="liquid-glass-panel flex items-center gap-3.5 rounded-2xl px-4 py-3.5 sm:px-5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#00629B] text-base font-bold uppercase text-white dark:bg-sky-500 dark:text-[#051324]">
              {(session.profile.full_name || session.email || "U").slice(0, 1)}
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold text-foreground">
                {session.profile.full_name || "Member"}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {session.email}
                {session.profile.college ? ` · ${session.profile.college}` : ""}
              </p>
            </div>
          </div>

          <NotificationSettingsForm
            initialEnabled={Boolean(session.profile.email_alerts_enabled)}
            initialExpiringEnabled={
              session.profile.email_alert_expiring_enabled !== false
            }
            initialCategoryIds={session.profile.email_alert_categories ?? []}
            userEmail={session.email}
            categories={categories}
            recentLogs={recentLogs}
          />
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
