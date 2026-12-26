"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import {
  Bell,
  Building2,
  Check,
  IdCard,
  Loader2,
  Shield,
  UserPlus,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  canManageRole,
  isMeaEngineeringCollege,
  MEA_EXEMPTION_COLLEGE,
  ROLE_DEFINITIONS,
  ROLE_ORDER,
  type UserRole,
} from "@/lib/rbac";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/controls";
import type { UserProfile } from "@/types/database";

interface NewUserNotificationProps {
  actorRole: UserRole;
}

const selectClassName =
  "flex h-9 w-full rounded-lg border border-input bg-card px-2.5 py-1.5 text-xs text-foreground shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

export function NewUserNotification({ actorRole }: NewUserNotificationProps) {
  const router = useRouter();
  const [queue, setQueue] = React.useState<UserProfile[]>([]);
  const [dismissed, setDismissed] = React.useState(false);
  const [selectedRole, setSelectedRole] = React.useState<UserRole>("ieee_member");
  const [execomVerified, setExecomVerified] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const assignableRoles = React.useMemo(
    () => ROLE_ORDER.filter((role) => canManageRole(actorRole, role)),
    [actorRole]
  );

  const currentUser = queue[0] ?? null;

  React.useEffect(() => {
    if (!currentUser) return;
    setSelectedRole(currentUser.role);
    setExecomVerified(Boolean(currentUser.execom_verified));
  }, [currentUser]);

  // Initial fetch of newly created accounts awaiting admin role review
  React.useEffect(() => {
    let active = true;

    async function loadPending() {
      try {
        const res = await fetch("/api/users?pending_review=true", {
          cache: "no-store",
        });
        if (!res.ok) return;
        const json = await res.json().catch(() => ({}));
        if (!active || !Array.isArray(json.items)) return;
        setQueue(json.items as UserProfile[]);
      } catch {
        // Silent — non-blocking notification widget
      }
    }

    void loadPending();

    const supabase = createClient();
    const channel = supabase
      .channel("admin-new-users")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "users",
        },
        (payload) => {
          const row = payload.new as Partial<UserProfile> | undefined;
          if (!row?.id || !row.email) return;
          if (row.role_reviewed) return;

          const newUser = row as UserProfile;
          setQueue((prev) => {
            if (prev.some((u) => u.id === newUser.id)) return prev;
            return [newUser, ...prev];
          });
          setDismissed(false);
          toast.info(`New account created: ${newUser.full_name || newUser.email}`, {
            description: "Assigned default IEEE Member role. Review to assign another role.",
          });
        }
      )
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, []);

  const handleReview = async (mode: "assign" | "keep") => {
    if (!currentUser) return;
    setSaving(true);
    try {
      const targetRole = mode === "keep" ? "ieee_member" : selectedRole;
      const verifyExecom =
        mode === "assign" && targetRole === "ieee_execom" ? execomVerified : false;

      const res = await fetch("/api/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: currentUser.id,
          role: targetRole,
          execom_verified: verifyExecom,
          role_reviewed: true,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || "Could not update user role.");
      }

      toast.success(
        mode === "keep"
          ? `${currentUser.full_name || currentUser.email} kept as IEEE Member`
          : `Assigned ${ROLE_DEFINITIONS[targetRole].label} to ${currentUser.full_name || currentUser.email}`
      );
      setQueue((prev) => prev.filter((u) => u.id !== currentUser.id));
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save role");
    } finally {
      setSaving(false);
    }
  };

  if (queue.length === 0) return null;

  // Compact pill when admin temporarily minimizes the popup
  if (dismissed) {
    return (
      <button
        type="button"
        onClick={() => setDismissed(false)}
        className="liquid-glass-cta fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] z-50 inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold text-white shadow-xl transition-transform hover:scale-105 cursor-pointer sm:bottom-5 sm:right-5 dark:text-[#051324]"
      >
        <Bell className="h-4 w-4" />
        {queue.length} New {queue.length === 1 ? "Account" : "Accounts"} to Review
      </button>
    );
  }

  const isMea = isMeaEngineeringCollege(currentUser.college);

  return (
    <AnimatePresence>
      <motion.aside
        key={currentUser.id}
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.96 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        role="dialog"
        aria-label="New account role assignment notification"
        className="liquid-glass-modal fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] z-50 w-[min(24rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-primary/25 p-5 shadow-2xl sm:bottom-5 sm:right-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <UserPlus className="h-4.5 w-4.5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-sm font-bold text-foreground">
                  New Account Created
                </h2>
                <Badge variant="warning" className="text-[10px] px-1.5 py-0">
                  {queue.length} pending
                </Badge>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Default role: IEEE Member · Assign another role?
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Minimize notification"
            className="rounded-lg p-1 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-2 rounded-xl border border-border/80 bg-background/60 p-3 text-xs">
          <p className="font-semibold text-foreground truncate">
            {currentUser.full_name || "New User"}
          </p>
          <p className="text-muted-foreground truncate">{currentUser.email}</p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-[11px] text-muted-foreground">
            {currentUser.ieee_member_id && (
              <span className="inline-flex items-center gap-1">
                <IdCard className="h-3 w-3 shrink-0" />
                {currentUser.ieee_member_id}
              </span>
            )}
            {currentUser.college && (
              <span className="inline-flex items-center gap-1 truncate max-w-full">
                <Building2 className="h-3 w-3 shrink-0" />
                <span className="truncate">{currentUser.college}</span>
              </span>
            )}
          </div>
        </div>

        <div className="mt-3.5 space-y-3">
          <div className="space-y-1">
            <Label htmlFor="new-user-role-select" className="text-xs">
              Assign Role
            </Label>
            <select
              id="new-user-role-select"
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value as UserRole)}
              disabled={saving}
              className={selectClassName}
            >
              {assignableRoles.map((r) => (
                <option key={r} value={r}>
                  L{ROLE_DEFINITIONS[r].level} — {ROLE_DEFINITIONS[r].label}
                </option>
              ))}
            </select>
          </div>

          {selectedRole === "ieee_execom" && (
            <label
              htmlFor="new-user-execom-verified"
              className="flex cursor-pointer items-start gap-2 rounded-xl border border-amber-200/80 bg-amber-50/70 p-2.5 text-[11px] text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/35 dark:text-amber-200"
            >
              <input
                id="new-user-execom-verified"
                type="checkbox"
                checked={execomVerified}
                onChange={(e) => setExecomVerified(e.target.checked)}
                disabled={saving}
                className="mt-0.5 h-3.5 w-3.5 rounded accent-primary"
              />
              <span>
                <span className="font-semibold inline-flex items-center gap-1">
                  <Shield className="h-3 w-3" />
                  Verify IEEE Execom Membership
                </span>
                <span className="block opacity-85 mt-0.5">
                  {isMea
                    ? `Required before granting free ${MEA_EXEMPTION_COLLEGE} waiver.`
                    : "Confirm this student is an active IEEE Execom officer."}
                </span>
              </span>
            </label>
          )}

          <div className="flex items-center gap-2 pt-0.5">
            <Button
              type="button"
              size="sm"
              className="flex-1"
              onClick={() => void handleReview("assign")}
              disabled={saving}
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check className="h-3.5 w-3.5" />
              )}
              Save Role
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleReview("keep")}
              disabled={saving}
            >
              Keep Member
            </Button>
          </div>

          <div className="text-center">
            <Link
              href="/admin/users"
              onClick={() => setDismissed(true)}
              className="text-[11px] font-medium text-primary hover:underline"
            >
              Open Users &amp; Roles manager →
            </Link>
          </div>
        </div>
      </motion.aside>
    </AnimatePresence>
  );
}
