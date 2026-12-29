"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  CheckCircle2,
  CreditCard,
  IndianRupee,
  Loader2,
  QrCode,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export interface PaymentRecord {
  id: string;
  user_id: string;
  plan_id: string;
  amount_inr: number;
  method: "razorpay" | "upi_manual";
  status: "created" | "pending_verification" | "paid" | "failed" | "rejected";
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  utr_number: string | null;
  payer_note: string | null;
  created_at: string;
  users?: {
    full_name?: string | null;
    email?: string | null;
    college?: string | null;
    ieee_member_id?: string | null;
  } | null;
}

const PLAN_LABELS: Record<string, string> = {
  monthly: "Monthly Pass",
  semester: "Semester Pass",
  annual: "Annual Student Pass",
};

export function PaymentsManager({ initialItems }: { initialItems: PaymentRecord[] }) {
  const router = useRouter();
  const [items, setItems] = React.useState<PaymentRecord[]>(initialItems);
  const [filter, setFilter] = React.useState<"all" | "pending_verification" | "paid">("all");
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [refreshing, setRefreshing] = React.useState(false);

  const visible = React.useMemo(() => {
    if (filter === "all") return items;
    return items.filter((p) => p.status === filter);
  }, [items, filter]);

  const stats = React.useMemo(() => {
    let pending = 0;
    let totalInr = 0;
    let paidCount = 0;
    for (const p of items) {
      if (p.status === "pending_verification") pending++;
      if (p.status === "paid") {
        paidCount++;
        totalInr += p.amount_inr;
      }
    }
    return { pending, paidCount, totalInr };
  }, [items]);

  const refresh = async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/admin/payments", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.items)) {
        setItems(data.items as PaymentRecord[]);
      }
    } finally {
      setRefreshing(false);
    }
  };

  const handleReview = async (id: string, action: "approve" | "reject") => {
    setBusyId(id);
    try {
      const res = await fetch("/api/admin/payments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || "Action failed.");
      }
      setItems((prev) =>
        prev.map((p) =>
          p.id === id ? { ...p, status: action === "approve" ? "paid" : "rejected" } : p
        )
      );
      toast.success(data?.message || (action === "approve" ? "Approved!" : "Rejected"));
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update payment.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Payments &amp; Approvals
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Verify Direct UPI UTR transfers and review completed Razorpay payments.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void refresh()} disabled={refreshing}>
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Pending UPI Checks</p>
              <p className="font-display text-2xl font-bold tabular-nums">{stats.pending}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Paid Orders</p>
              <p className="font-display text-2xl font-bold tabular-nums">{stats.paidCount}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <IndianRupee className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Verified Revenue</p>
              <p className="font-display text-2xl font-bold tabular-nums">₹{stats.totalInr}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["all", "All"],
            ["pending_verification", `Pending (${stats.pending})`],
            ["paid", "Paid"],
          ] as const
        ).map(([key, label]) => (
          <Button
            key={key}
            size="sm"
            variant={filter === key ? "default" : "outline"}
            onClick={() => setFilter(key)}
          >
            {label}
          </Button>
        ))}
      </div>

      {/* Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Plan &amp; Amount</th>
                <th className="px-4 py-3">Method &amp; Reference</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {visible.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-sm text-muted-foreground">
                    No payments found for this filter.
                  </td>
                </tr>
              ) : (
                visible.map((p) => {
                  const isBusy = busyId === p.id;
                  return (
                    <tr key={p.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3.5 max-w-[220px]">
                        <p className="font-medium text-foreground truncate">
                          {p.users?.full_name || "Student"}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {p.users?.email || p.user_id}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <p className="font-semibold text-foreground">
                          {PLAN_LABELS[p.plan_id] || p.plan_id}
                        </p>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          ₹{p.amount_inr}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                          {p.method === "razorpay" ? (
                            <CreditCard className="h-3.5 w-3.5 text-primary" />
                          ) : (
                            <QrCode className="h-3.5 w-3.5 text-emerald-600" />
                          )}
                          {p.method === "razorpay" ? "Razorpay" : "Direct UPI"}
                        </div>
                        <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                          {p.utr_number || p.razorpay_payment_id || p.razorpay_order_id || "—"}
                        </p>
                        {p.payer_note && (
                          <p className="text-[11px] text-muted-foreground truncate max-w-[200px]">
                            {p.payer_note}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <Badge
                          variant={
                            p.status === "paid"
                              ? "success"
                              : p.status === "pending_verification"
                              ? "warning"
                              : p.status === "rejected" || p.status === "failed"
                              ? "destructive"
                              : "secondary"
                          }
                        >
                          {p.status.replace("_", " ")}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-xs text-muted-foreground">
                        {formatDate(p.created_at)}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        {p.status === "pending_verification" ? (
                          <div className="inline-flex items-center gap-2">
                            <Button
                              size="sm"
                              disabled={isBusy}
                              onClick={() => void handleReview(p.id, "approve")}
                            >
                              {isBusy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              )}
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isBusy}
                              onClick={() => void handleReview(p.id, "reject")}
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Reject
                            </Button>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
