"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Building2,
  CheckCircle2,
  Loader2,
  Pencil,
  Save,
  Search,
  Shield,
  Sparkles,
  Users,
} from "lucide-react";
import {
  canManageRole,
  evaluateSubscription,
  isMeaEngineeringCollege,
  MEA_EXEMPTION_COLLEGE,
  ROLE_DEFINITIONS,
  ROLE_ORDER,
  type SubscriptionStatus,
  type UserRole,
} from "@/lib/rbac";
import { cn, formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/controls";
import type { UserProfile } from "@/types/database";

interface UsersManagerProps {
  initialUsers: UserProfile[];
  actorRole: UserRole;
  actorId: string;
}

const selectClassName =
  "flex h-9 w-full rounded-lg border border-input bg-card px-2.5 py-1.5 text-xs text-foreground shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

const SUB_OPTIONS: { value: SubscriptionStatus; label: string }[] = [
  { value: "none", label: "None" },
  { value: "pending", label: "Pending" },
  { value: "active", label: "Active" },
  { value: "expired", label: "Expired" },
];

export function UsersManager({ initialUsers, actorRole, actorId }: UsersManagerProps) {
  const router = useRouter();
  const [users, setUsers] = React.useState<UserProfile[]>(initialUsers);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [roleFilter, setRoleFilter] = React.useState<string>("all");
  const [savingId, setSavingId] = React.useState<string | null>(null);

  const [editTarget, setEditTarget] = React.useState<UserProfile | null>(null);
  const [editFullName, setEditFullName] = React.useState("");
  const [editCollege, setEditCollege] = React.useState("");
  const [editPosition, setEditPosition] = React.useState("");
  const [editExecomVerified, setEditExecomVerified] = React.useState(false);
  const [editExpiry, setEditExpiry] = React.useState("");
  const [editRole, setEditRole] = React.useState<UserRole>("ieee_member");
  const [editSub, setEditSub] = React.useState<SubscriptionStatus>("none");
  const [savingDialog, setSavingDialog] = React.useState(false);

  const assignableRoles = React.useMemo(
    () => ROLE_ORDER.filter((role) => canManageRole(actorRole, role)),
    [actorRole]
  );

  const filtered = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.email.toLowerCase().includes(q) ||
        u.full_name.toLowerCase().includes(q) ||
        u.college.toLowerCase().includes(q) ||
        u.execom_position.toLowerCase().includes(q) ||
        u.ieee_member_id.toLowerCase().includes(q)
      );
    });
  }, [users, searchQuery, roleFilter]);

  const stats = React.useMemo(() => {
    let activePaid = 0;
    let meaWaivers = 0;
    let staffCount = 0;
    for (const u of users) {
      if (u.subscription_status === "active") activePaid++;
      if (u.role === "ieee_execom" && u.execom_verified && isMeaEngineeringCollege(u.college)) meaWaivers++;
      if (u.role === "tech" || u.role === "admin" || u.role === "dev") staffCount++;
    }
    return { total: users.length, activePaid, meaWaivers, staffCount };
  }, [users]);

  const patchUser = async (
    id: string,
    updates: Partial<{
      full_name: string;
      role: UserRole;
      subscription_status: SubscriptionStatus;
      subscription_expires_at: string | null;
      college: string;
      execom_position: string;
      execom_verified: boolean;
      role_reviewed: boolean;
    }>
  ) => {
    setSavingId(id);
    try {
      const res = await fetch("/api/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...updates }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || `Failed to update user (${res.status})`);
      }
      if (json.item) {
        setUsers((prev) => prev.map((u) => (u.id === id ? (json.item as UserProfile) : u)));
      }
      toast.success("User updated");
      router.refresh();
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update user");
      return false;
    } finally {
      setSavingId(null);
    }
  };

  const openEditDialog = (user: UserProfile) => {
    setEditTarget(user);
    setEditFullName(user.full_name ?? "");
    setEditRole(user.role);
    setEditSub(user.subscription_status);
    setEditExpiry(user.subscription_expires_at ? user.subscription_expires_at.slice(0, 10) : "");
    setEditCollege(user.college ?? "");
    setEditPosition(user.execom_position ?? "");
    setEditExecomVerified(Boolean(user.execom_verified));
  };

  const handleSaveDialog = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editTarget) return;
    setSavingDialog(true);
    const ok = await patchUser(editTarget.id, {
      full_name: editFullName.trim(),
      role: editRole,
      subscription_status: editSub,
      subscription_expires_at: editExpiry ? `${editExpiry}T23:59:59Z` : null,
      college: editCollege.trim(),
      execom_position: editPosition.trim(),
      execom_verified: editExecomVerified,
      role_reviewed: true,
    });
    setSavingDialog(false);
    if (ok) {
      setEditTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Users &amp; Roles
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage 6-tier RBAC roles, paid subscriptions, and admin-verified{" "}
            <span className="font-medium text-foreground">{MEA_EXEMPTION_COLLEGE}</span> IEEE Execom
            waivers.
          </p>
        </div>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium w-fit",
            ROLE_DEFINITIONS[actorRole].badgeClass
          )}
        >
          <Shield className="h-3.5 w-3.5" />
          Acting as {ROLE_DEFINITIONS[actorRole].label} (max assignable:{" "}
          {actorRole === "dev" ? "Dev" : "Admin"})
        </span>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total Accounts</p>
              <p className="font-display text-2xl font-bold tabular-nums">{stats.total}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Active Paid</p>
              <p className="font-display text-2xl font-bold tabular-nums">{stats.activePaid}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Verified Execom Waivers</p>
              <p className="font-display text-2xl font-bold tabular-nums">{stats.meaWaivers}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Staff / Admin / Dev</p>
              <p className="font-display text-2xl font-bold tabular-nums">{stats.staffCount}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4 flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search name, email, college, position, or IEEE ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
              aria-label="Search users"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className={cn(selectClassName, "h-10 md:w-56 text-sm")}
            aria-label="Filter by role"
          >
            <option value="all">All roles</option>
            {ROLE_ORDER.map((r) => (
              <option key={r} value={r}>
                L{ROLE_DEFINITIONS[r].level} — {ROLE_DEFINITIONS[r].label}
              </option>
            ))}
          </select>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">College &amp; Waiver</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Subscription</th>
                <th className="px-4 py-3 whitespace-nowrap">Expires</th>
                <th className="px-4 py-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-sm text-muted-foreground">
                    No users match your current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((user) => {
                  const canEdit = canManageRole(actorRole, user.role);
                  const isBusy = savingId === user.id;
                  const subEval = evaluateSubscription({
                    role: user.role,
                    college: user.college,
                    execomVerified: user.execom_verified,
                    subscriptionStatus: user.subscription_status,
                    subscriptionExpiresAt: user.subscription_expires_at,
                  });

                  return (
                    <tr key={user.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3.5 max-w-[240px]">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="font-medium text-foreground truncate">
                              {user.full_name || "Unnamed User"}
                            </p>
                            {user.id === actorId && (
                              <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                                You
                              </Badge>
                            )}
                            {!user.role_reviewed && (
                              <Badge variant="warning" className="text-[10px] px-1.5 py-0">
                                New
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                          {user.execom_position && (
                            <p className="text-[11px] text-primary truncate">
                              {user.execom_position}
                            </p>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 max-w-[220px]">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 text-xs text-foreground truncate">
                            <Building2 className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                            <span className="truncate">{user.college || "—"}</span>
                          </div>
                          {subEval.isMeaExempt ? (
                            <Badge variant="success" className="text-[10px]">
                              <Sparkles className="h-2.5 w-2.5" />
                              Free (Verified Execom)
                            </Badge>
                          ) : (
                            user.role === "ieee_execom" &&
                            isMeaEngineeringCollege(user.college) && (
                              <Badge variant="warning" className="text-[10px]">
                                Unverified — Needs Check
                              </Badge>
                            )
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 min-w-[165px]">
                        {canEdit ? (
                          <select
                            value={user.role}
                            disabled={isBusy}
                            onChange={(e) =>
                              patchUser(user.id, {
                                role: e.target.value as UserRole,
                                role_reviewed: true,
                              })
                            }
                            className={selectClassName}
                            aria-label={`Role for ${user.email}`}
                          >
                            {assignableRoles.map((r) => (
                              <option key={r} value={r}>
                                L{ROLE_DEFINITIONS[r].level} · {ROLE_DEFINITIONS[r].label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span
                            className={cn(
                              "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
                              ROLE_DEFINITIONS[user.role].badgeClass
                            )}
                          >
                            {ROLE_DEFINITIONS[user.role].label}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 min-w-[140px]">
                        <div className="space-y-1">
                          {canEdit ? (
                            <select
                              value={user.subscription_status}
                              disabled={isBusy}
                              onChange={(e) =>
                                patchUser(user.id, {
                                  subscription_status: e.target.value as SubscriptionStatus,
                                })
                              }
                              className={selectClassName}
                              aria-label={`Subscription status for ${user.email}`}
                            >
                              {SUB_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <Badge variant={subEval.hasAccess ? "success" : "warning"}>
                              {subEval.statusLabel}
                            </Badge>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap text-xs text-muted-foreground tabular-nums">
                        {formatDate(user.subscription_expires_at)}
                      </td>

                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          {isBusy && <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />}
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            disabled={!canEdit || isBusy}
                            onClick={() => openEditDialog(user)}
                            aria-label={`Edit details for ${user.email}`}
                            title={
                              canEdit
                                ? "Edit name, college, expiry, and position"
                                : "Only Dev can modify higher-tier accounts"
                            }
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-border bg-muted/30 px-4 py-2.5 text-xs text-muted-foreground">
          Showing {filtered.length} of {users.length} accounts
        </div>
      </Card>

      {/* Full Edit Dialog */}
      <Dialog
        open={Boolean(editTarget)}
        onOpenChange={(open) => {
          if (!open) setEditTarget(null);
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Account &amp; Subscription</DialogTitle>
            <DialogDescription>
              {editTarget?.full_name || "User"} ({editTarget?.email})
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveDialog} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="edit-full-name">Full Name</Label>
                <Input
                  id="edit-full-name"
                  value={editFullName}
                  onChange={(e) => setEditFullName(e.target.value)}
                  maxLength={120}
                  placeholder="Enter full name"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit-role">Role</Label>
                <select
                  id="edit-role"
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value as UserRole)}
                  className={cn(selectClassName, "h-10 text-sm")}
                >
                  {assignableRoles.map((r) => (
                    <option key={r} value={r}>
                      L{ROLE_DEFINITIONS[r].level} — {ROLE_DEFINITIONS[r].label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit-sub">Subscription Status</Label>
                <select
                  id="edit-sub"
                  value={editSub}
                  onChange={(e) => setEditSub(e.target.value as SubscriptionStatus)}
                  className={cn(selectClassName, "h-10 text-sm")}
                >
                  {SUB_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="edit-expiry">Subscription Expiry Date (optional)</Label>
                <Input
                  id="edit-expiry"
                  type="date"
                  value={editExpiry}
                  onChange={(e) => setEditExpiry(e.target.value)}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="edit-college">College / Student Branch</Label>
                  <button
                    type="button"
                    onClick={() => setEditCollege(MEA_EXEMPTION_COLLEGE)}
                    className="rounded-full border border-border bg-secondary/70 px-2.5 py-0.5 text-[11px] font-medium hover:bg-secondary cursor-pointer"
                  >
                    Set MEA College
                  </button>
                </div>
                <Input
                  id="edit-college"
                  value={editCollege}
                  onChange={(e) => setEditCollege(e.target.value)}
                  placeholder="e.g. MEA ENGINEERING COLLEGE"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="edit-position">Execom Position</Label>
                <Input
                  id="edit-position"
                  value={editPosition}
                  onChange={(e) => setEditPosition(e.target.value)}
                  placeholder="e.g. Chair, Vice Chair, Secretary"
                />
              </div>

              <div className="sm:col-span-2 rounded-xl border border-border bg-muted/40 p-3.5">
                <label
                  htmlFor="edit-execom-verified"
                  className="flex cursor-pointer items-start gap-3"
                >
                  <input
                    id="edit-execom-verified"
                    type="checkbox"
                    checked={editExecomVerified}
                    onChange={(e) => setEditExecomVerified(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-input accent-primary"
                  />
                  <div className="space-y-0.5 text-xs">
                    <p className="font-semibold text-foreground">
                      Admin-Verified IEEE Execom Member
                    </p>
                    <p className="text-muted-foreground leading-relaxed">
                      Only check after confirming this user is an active IEEE Execom officer.
                      The free {MEA_EXEMPTION_COLLEGE} waiver applies only when Role is{" "}
                      <strong>IEEE Execom</strong> and this box is checked.
                    </p>
                  </div>
                </label>
              </div>
            </div>

            {editRole === "ieee_execom" && isMeaEngineeringCollege(editCollege) && (
              editExecomVerified ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-3 text-xs text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    <strong>Free (Verified Execom)</strong> waiver applies to this verified{" "}
                    {MEA_EXEMPTION_COLLEGE} Execom account.
                  </span>
                </div>
              ) : (
                <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200 flex items-center gap-2">
                  <Shield className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>
                    Not verified yet — a paid subscription is still required until you verify
                    their IEEE Execom membership above.
                  </span>
                </div>
              )
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditTarget(null)}
                disabled={savingDialog}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={savingDialog}>
                {savingDialog ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
