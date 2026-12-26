"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Search,
  Download,
  Trash2,
  Users,
  CheckCircle2,
  MessageSquare,
  Loader2,
  GraduationCap,
} from "lucide-react";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/controls";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Subscriber, UserRole } from "@/types/database";

interface SubscribersManagerProps {
  initialSubscribers: Subscriber[];
  userRole: UserRole;
}

function escapeCsvCell(value: string | boolean | null | undefined): string {
  const raw = value === null || value === undefined ? "" : String(value);
  // Prevent CSV formula injection
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function SubscribersManager({
  initialSubscribers,
  userRole,
}: SubscribersManagerProps) {
  const router = useRouter();
  const isAdmin = userRole === "admin";

  const [subscribers, setSubscribers] = React.useState<Subscriber[]>(initialSubscribers);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [filterMode, setFilterMode] = React.useState<"all" | "active" | "whatsapp">("all");
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<Subscriber | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const stats = React.useMemo(() => {
    const active = subscribers.filter((s) => s.is_active).length;
    const whatsapp = subscribers.filter((s) => s.whatsapp_opt_in).length;
    return { total: subscribers.length, active, whatsapp };
  }, [subscribers]);

  const filtered = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return subscribers.filter((s) => {
      if (filterMode === "active" && !s.is_active) return false;
      if (filterMode === "whatsapp" && !s.whatsapp_opt_in) return false;
      if (!q) return true;
      return (
        s.email.toLowerCase().includes(q) ||
        s.full_name.toLowerCase().includes(q) ||
        s.college.toLowerCase().includes(q) ||
        (s.whatsapp_number ?? "").toLowerCase().includes(q)
      );
    });
  }, [subscribers, searchQuery, filterMode]);

  const handlePatch = async (
    sub: Subscriber,
    patch: Partial<Pick<Subscriber, "is_active" | "whatsapp_opt_in">>
  ) => {
    setBusyId(sub.id);
    try {
      const res = await fetch(`/api/subscribers/${sub.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || "Failed to update subscriber");
      }
      setSubscribers((prev) =>
        prev.map((item) => (item.id === sub.id ? { ...item, ...patch } : item))
      );
      toast.success("Subscriber updated");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update subscriber");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/subscribers/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || "Failed to delete subscriber");
      }
      setSubscribers((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      toast.success("Subscriber removed");
      setDeleteTarget(null);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete subscriber");
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCsv = () => {
    if (filtered.length === 0) {
      toast.error("No subscribers to export.");
      return;
    }

    const headers = [
      "Full Name",
      "Email",
      "College",
      "Active",
      "WhatsApp Opt-In",
      "WhatsApp Number",
      "Subscribed At",
    ];
    const rows = filtered.map((s) =>
      [
        escapeCsvCell(s.full_name),
        escapeCsvCell(s.email),
        escapeCsvCell(s.college),
        escapeCsvCell(s.is_active ? "Yes" : "No"),
        escapeCsvCell(s.whatsapp_opt_in ? "Yes" : "No"),
        escapeCsvCell(s.whatsapp_number ?? ""),
        escapeCsvCell(s.subscribed_at),
      ].join(",")
    );

    const csv = [headers.join(","), ...rows].join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ieee-kerala-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filtered.length} subscriber(s) to CSV`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Newsletter Subscribers
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage weekly digest recipients, college distribution, and WhatsApp alert opt-ins.
          </p>
        </div>
        <Button type="button" variant="outline" onClick={handleExportCsv}>
          <Download className="h-4 w-4" />
          Export CSV
        </Button>
      </div>

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Total Subscribers</p>
              <p className="font-display text-3xl font-bold tabular-nums mt-1">{stats.total}</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Users className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Active Email Digest</p>
              <p className="font-display text-3xl font-bold tabular-nums mt-1">{stats.active}</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground">WhatsApp Opt-Ins</p>
              <p className="font-display text-3xl font-bold tabular-nums mt-1">{stats.whatsapp}</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-100 text-teal-700 dark:bg-teal-950/70 dark:text-teal-300">
              <MessageSquare className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search name, email, college, or WhatsApp number..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
              aria-label="Search subscribers"
            />
          </div>
          <div className="flex items-center gap-2">
            {(
              [
                { id: "all", label: "All" },
                { id: "active", label: "Active" },
                { id: "whatsapp", label: "WhatsApp" },
              ] as const
            ).map((btn) => (
              <Button
                key={btn.id}
                type="button"
                size="sm"
                variant={filterMode === btn.id ? "default" : "outline"}
                onClick={() => setFilterMode(btn.id)}
              >
                {btn.label}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-3">Subscriber</th>
                <th className="px-4 py-3">College</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3">Active</th>
                <th className="px-4 py-3">WhatsApp</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <Users className="h-8 w-8 text-muted-foreground" />
                      <p className="font-medium text-foreground">No subscribers found</p>
                      <p className="text-xs text-muted-foreground">
                        Try clearing your search or filter.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((sub) => (
                  <tr key={sub.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3.5">
                      <div className="space-y-0.5">
                        <p className="font-medium text-foreground">{sub.full_name || "—"}</p>
                        <p className="text-xs text-muted-foreground">{sub.email}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1.5 text-xs text-foreground">
                        <GraduationCap className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <span>{sub.college || "—"}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-xs text-muted-foreground tabular-nums">
                      {formatDate(sub.subscribed_at)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={sub.is_active}
                          disabled={busyId === sub.id}
                          onCheckedChange={(checked) => handlePatch(sub, { is_active: checked })}
                          aria-label={`Toggle active status for ${sub.email}`}
                        />
                        <Badge variant={sub.is_active ? "success" : "secondary"}>
                          {sub.is_active ? "Active" : "Paused"}
                        </Badge>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={sub.whatsapp_opt_in}
                          disabled={busyId === sub.id}
                          onCheckedChange={(checked) =>
                            handlePatch(sub, { whatsapp_opt_in: checked })
                          }
                          aria-label={`Toggle WhatsApp opt-in for ${sub.email}`}
                        />
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {sub.whatsapp_number || (sub.whatsapp_opt_in ? "Opted in" : "Off")}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <span
                        title={
                          isAdmin
                            ? "Delete subscriber"
                            : "Only administrators can delete subscribers"
                        }
                      >
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleteTarget(sub)}
                          disabled={!isAdmin}
                          aria-label={`Delete ${sub.email}`}
                          className="text-muted-foreground hover:text-destructive disabled:opacity-40"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-border bg-muted/30 px-4 py-2.5 text-xs text-muted-foreground">
          Showing {filtered.length} of {subscribers.length} subscribers
        </div>
      </Card>

      {/* Delete confirmation */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Remove Subscriber</DialogTitle>
            <DialogDescription>
              Permanently delete{" "}
              <span className="font-medium text-foreground">{deleteTarget?.email}</span> from the
              subscriber list?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
              Delete Subscriber
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
