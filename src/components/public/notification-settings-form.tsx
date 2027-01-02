"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  Bell,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  Sparkles,
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import type { Category, EmailAlertLog } from "@/types/database";
import { CategoryIcon } from "@/components/category-icon";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label, Switch } from "@/components/ui/controls";

interface NotificationSettingsFormProps {
  initialEnabled: boolean;
  initialExpiringEnabled: boolean;
  initialCategoryIds: string[];
  userEmail: string;
  categories: Category[];
  recentLogs: EmailAlertLog[];
  /** Hide inline logs when the parent layout renders RecentEmailAlertsCard separately. */
  showLogs?: boolean;
}

export function RecentEmailAlertsCard({
  recentLogs,
}: {
  recentLogs: EmailAlertLog[];
}) {
  return (
    <div className="liquid-glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
      <div className="flex items-center gap-2">
        <Mail className="h-4 w-4 text-primary" aria-hidden="true" />
        <h3 className="font-display text-sm font-bold text-foreground">
          Recent Email Alerts
        </h3>
      </div>

      {recentLogs.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/80 bg-white/30 px-4 py-8 text-center dark:bg-[#0d1f38]/25">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Bell className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="mt-3 text-sm font-semibold text-foreground">
            No notifications yet
          </p>
          <p className="mt-1 max-w-sm text-xs text-muted-foreground">
            Enable &ldquo;Receive email alerts&rdquo; above to get notified when new verified opportunities or expiring reminders arrive.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-border/70">
          {recentLogs.map((log) => (
            <li
              key={log.id}
              className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">
                  {log.subject}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {log.alert_type === "expiring_soon"
                    ? "Expiring Soon Reminder"
                    : "New Opportunity Alert"}{" "}
                  · {formatDate(log.sent_at, "long")}
                </p>
              </div>
              <Badge
                variant={
                  log.status === "sent"
                    ? "success"
                    : log.status === "simulated"
                      ? "warning"
                      : "destructive"
                }
              >
                {log.status === "sent"
                  ? "Sent"
                  : log.status === "simulated"
                    ? "Queued"
                    : "Failed"}
              </Badge>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function NotificationSettingsForm({
  initialEnabled,
  initialExpiringEnabled,
  initialCategoryIds,
  userEmail,
  categories,
  recentLogs,
  showLogs = true,
}: NotificationSettingsFormProps) {
  const [enabled, setEnabled] = React.useState(initialEnabled);
  const [expiringEnabled, setExpiringEnabled] = React.useState(initialExpiringEnabled);
  const [selectedCategories, setSelectedCategories] = React.useState<string[]>(
    initialCategoryIds
  );
  const [saving, setSaving] = React.useState(false);
  const [savedNotice, setSavedNotice] = React.useState(false);

  const toggleCategory = (catId: string) => {
    setSavedNotice(false);
    setSelectedCategories((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);

    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email_alerts_enabled: enabled,
          email_alert_expiring_enabled: expiringEnabled,
          email_alert_categories: selectedCategories,
        }),
      });

      const data = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!response.ok) {
        throw new Error(data?.error || "Unable to save preferences.");
      }

      setSavedNotice(true);
      toast.success(
        enabled
          ? "Email alert preferences saved!"
          : "Email alerts turned off and preferences saved."
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not save preferences."
      );
    } finally {
      setSaving(false);
    }
  };

  const allCategoriesSelected = selectedCategories.length === 0;

  return (
    <div className="h-full space-y-6">
      <form
        onSubmit={(e) => void handleSave(e)}
        className="liquid-glass-card flex h-full flex-col justify-between rounded-3xl p-5 sm:p-7 space-y-6"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary/12 text-primary">
            <Bell className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-foreground">
              Email Alerts
            </h2>
            <p className="text-sm text-muted-foreground">
              Alerts will be sent to{" "}
              <span className="font-medium text-foreground">{userEmail}</span>{" "}
              only when opted in.
            </p>
          </div>
        </div>

        {/* Primary Opt-in Toggle */}
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-border/75 bg-white/55 p-4 backdrop-blur-xs dark:bg-[#0d1f38]/55">
          <div className="space-y-0.5 pr-2">
            <Label
              htmlFor="email-alerts-enabled"
              className="text-sm font-semibold text-foreground cursor-pointer"
            >
              Receive email alerts
            </Label>
            <p className="text-xs text-muted-foreground">
              Get notified when new verified opportunities matching your interests are published.
            </p>
          </div>
          <Switch
            id="email-alerts-enabled"
            checked={enabled}
            onCheckedChange={(checked) => {
              setSavedNotice(false);
              setEnabled(checked);
            }}
          />
        </div>

        {/* Expiring Saved Opportunities Toggle */}
        <div
          className={cn(
            "space-y-5 transition-opacity duration-200",
            !enabled && "opacity-55"
          )}
        >
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-border/70 bg-white/45 p-4 backdrop-blur-xs dark:bg-[#0d1f38]/40">
            <div className="flex items-start gap-3 pr-2">
              <Clock
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
              <div className="space-y-0.5">
                <Label
                  htmlFor="email-alert-expiring"
                  className="text-sm font-semibold text-foreground cursor-pointer"
                >
                  Saved opportunity expiring soon
                </Label>
                <p className="text-xs text-muted-foreground">
                  Optional reminder when an opportunity you bookmarked closes within 3 days.
                </p>
              </div>
            </div>
            <Switch
              id="email-alert-expiring"
              checked={expiringEnabled}
              disabled={!enabled}
              onCheckedChange={(checked) => {
                setSavedNotice(false);
                setExpiringEnabled(checked);
              }}
            />
          </div>

          {/* Category Preferences */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Categories you&apos;re interested in
                </p>
                <p className="text-xs text-muted-foreground">
                  {allCategoriesSelected
                    ? "Receiving alerts for all categories."
                    : `Selected ${selectedCategories.length} of ${categories.length} categories.`}
                </p>
              </div>
              {!allCategoriesSelected && (
                <button
                  type="button"
                  disabled={!enabled}
                  onClick={() => {
                    setSavedNotice(false);
                    setSelectedCategories([]);
                  }}
                  className="text-xs font-semibold text-primary hover:underline disabled:pointer-events-none"
                >
                  Reset to all
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => {
                const active = selectedCategories.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    disabled={!enabled}
                    aria-pressed={active}
                    onClick={() => toggleCategory(cat.id)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer disabled:cursor-not-allowed",
                      active
                        ? "border-primary bg-primary text-primary-foreground shadow-sm"
                        : "border-border/80 bg-white/60 text-foreground/85 hover:border-primary/45 hover:text-primary dark:bg-[#0d1f38]/60"
                    )}
                  >
                    <CategoryIcon name={cat.icon} className="h-3.5 w-3.5" />
                    {cat.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Save Action Bar */}
        <div className="flex flex-col gap-3 border-t border-border/70 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-h-[20px]">
            {savedNotice && (
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Preferences updated successfully.
              </p>
            )}
          </div>
          <Button
            type="submit"
            disabled={saving}
            className="w-full bg-[#00629B] text-white hover:bg-[#004f7c] sm:w-auto dark:bg-sky-500 dark:text-[#051324] dark:hover:bg-sky-400"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Save Preferences
              </>
            )}
          </Button>
        </div>
      </form>

      {/* Recent Alert Logs for this user */}
      {showLogs && <RecentEmailAlertsCard recentLogs={recentLogs} />}
    </div>
  );
}
