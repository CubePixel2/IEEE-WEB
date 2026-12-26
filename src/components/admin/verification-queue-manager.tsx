"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Sparkles,
  Loader2,
  ClipboardCheck,
  Calendar,
  MapPin,
  Building2,
  Globe,
  FileText,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { cn, formatDate, getSafeExternalUrl } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Label, Switch } from "@/components/ui/controls";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Category, QueueStatus, VerificationQueueItem } from "@/types/database";

interface VerificationQueueManagerProps {
  initialItems: VerificationQueueItem[];
  categories: Category[];
}

interface ReviewDraft {
  title: string;
  category_id: string;
  edited_summary: string;
  deadline: string;
  event_date: string;
  location: string;
  organizer: string;
  is_featured: boolean;
  reviewer_notes: string;
}

const selectClassName =
  "flex h-10 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

function toDateInput(val: string | null | undefined): string {
  if (!val) return "";
  return val.slice(0, 10);
}

function buildDraft(item: VerificationQueueItem, defaultCatId: string): ReviewDraft {
  return {
    title: item.title,
    category_id: item.suggested_category_id ?? defaultCatId,
    edited_summary: item.edited_summary ?? item.ai_summary ?? "",
    deadline: toDateInput(item.deadline),
    event_date: toDateInput(item.event_date),
    location: item.location ?? "",
    organizer: item.organizer ?? "",
    is_featured: false,
    reviewer_notes: item.reviewer_notes ?? "",
  };
}

function confidenceBadge(confidence: number | null) {
  if (confidence === null || Number.isNaN(confidence)) return null;
  const pct = Math.round(confidence * 100);
  const variant = pct >= 80 ? "success" : pct >= 55 ? "warning" : "destructive";
  return (
    <Badge variant={variant} className="tabular-nums">
      <Sparkles className="h-3 w-3" />
      AI {pct}% confidence
    </Badge>
  );
}

export function VerificationQueueManager({
  initialItems,
  categories,
}: VerificationQueueManagerProps) {
  const router = useRouter();
  const defaultCatId = categories[0]?.id ?? "";

  const [items, setItems] = React.useState<VerificationQueueItem[]>(initialItems);
  const [activeTab, setActiveTab] = React.useState<QueueStatus>("pending");
  const [expandedId, setExpandedId] = React.useState<string | null>(
    initialItems.find((i) => i.status === "pending")?.id ?? null
  );
  const [drafts, setDrafts] = React.useState<Record<string, ReviewDraft>>(() => {
    const map: Record<string, ReviewDraft> = {};
    initialItems.forEach((item) => {
      map[item.id] = buildDraft(item, defaultCatId);
    });
    return map;
  });
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [busyAction, setBusyAction] = React.useState<"approve" | "reject" | null>(null);

  const counts = React.useMemo(
    () => ({
      pending: items.filter((i) => i.status === "pending").length,
      approved: items.filter((i) => i.status === "approved").length,
      rejected: items.filter((i) => i.status === "rejected").length,
    }),
    [items]
  );

  const updateDraft = (id: string, patch: Partial<ReviewDraft>) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: {
        ...(prev[id] ?? buildDraft(items.find((i) => i.id === id)!, defaultCatId)),
        ...patch,
      },
    }));
  };

  const handleApprove = async (item: VerificationQueueItem) => {
    const draft = drafts[item.id] ?? buildDraft(item, defaultCatId);
    if (!draft.title.trim() || !draft.edited_summary.trim() || !draft.category_id) {
      toast.error("Title, category, and summary are required to publish.");
      return;
    }

    setBusyId(item.id);
    setBusyAction("approve");
    try {
      const res = await fetch(`/api/verification/${item.id}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: draft.title.trim(),
          category_id: draft.category_id,
          edited_summary: draft.edited_summary.trim(),
          is_featured: draft.is_featured,
          deadline: draft.deadline || null,
          event_date: draft.event_date || null,
          location: draft.location.trim() || null,
          organizer: draft.organizer.trim() || null,
          reviewer_notes: draft.reviewer_notes.trim() || null,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || "Failed to approve item");
      }

      setItems((prev) =>
        prev.map((i) =>
          i.id === item.id
            ? {
                ...i,
                status: "approved",
                title: draft.title.trim(),
                edited_summary: draft.edited_summary.trim(),
                suggested_category_id: draft.category_id,
                reviewer_notes: draft.reviewer_notes.trim() || null,
                reviewed_at: new Date().toISOString(),
              }
            : i
        )
      );
      toast.success("Approved and published to Opportunities!");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not approve item");
    } finally {
      setBusyId(null);
      setBusyAction(null);
    }
  };

  const handleReject = async (item: VerificationQueueItem) => {
    const draft = drafts[item.id] ?? buildDraft(item, defaultCatId);
    setBusyId(item.id);
    setBusyAction("reject");
    try {
      const res = await fetch(`/api/verification/${item.id}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reviewer_notes: draft.reviewer_notes.trim() || null,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || "Failed to reject item");
      }

      setItems((prev) =>
        prev.map((i) =>
          i.id === item.id
            ? {
                ...i,
                status: "rejected",
                reviewer_notes: draft.reviewer_notes.trim() || null,
                reviewed_at: new Date().toISOString(),
              }
            : i
        )
      );
      toast.success("Item rejected");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not reject item");
    } finally {
      setBusyId(null);
      setBusyAction(null);
    }
  };

  const renderList = (status: QueueStatus) => {
    const list = items.filter((i) => i.status === status);
    if (list.length === 0) {
      return (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 px-6 text-center">
            <ClipboardCheck className="h-10 w-10 text-muted-foreground mb-3" />
            <p className="font-display text-base font-semibold text-foreground">
              No {status} items
            </p>
            <p className="mt-1 text-sm text-muted-foreground max-w-md">
              {status === "pending"
                ? "All AI-collected items have been reviewed. Run the AI pipeline to fetch fresh opportunities."
                : `No items have been ${status} yet.`}
            </p>
          </CardContent>
        </Card>
      );
    }

    return (
      <div className="space-y-4">
        {list.map((item) => {
          const draft = drafts[item.id] ?? buildDraft(item, defaultCatId);
          const safeUrl = getSafeExternalUrl(item.source_url);
          const isPending = item.status === "pending";
          const isExpanded = isPending ? expandedId === item.id : expandedId === item.id;
          const isBusy = busyId === item.id;

          return (
            <Card
              key={item.id}
              className={cn(
                "overflow-hidden transition-shadow",
                item.is_duplicate && isPending && "border-amber-300 dark:border-amber-700/80"
              )}
            >
              {/* Duplicate warning banner */}
              {item.is_duplicate && (
                <div className="flex items-start gap-2.5 border-b border-amber-200 bg-amber-50 px-5 py-3 text-xs text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-200">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                  <div className="space-y-0.5">
                    <p className="font-semibold">Potential Duplicate Detected</p>
                    <p className="leading-relaxed opacity-90">
                      {item.duplicate_reason ||
                        "This item closely matches an existing opportunity or queued entry. Verify carefully before publishing."}
                    </p>
                  </div>
                </div>
              )}

              <CardHeader className="pb-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-2 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {confidenceBadge(item.ai_confidence)}
                      {item.categories && (
                        <Badge variant="outline">{item.categories.name}</Badge>
                      )}
                      {item.status === "approved" && (
                        <Badge variant="success">
                          <CheckCircle2 className="h-3 w-3" />
                          Approved
                        </Badge>
                      )}
                      {item.status === "rejected" && (
                        <Badge variant="destructive">
                          <XCircle className="h-3 w-3" />
                          Rejected
                        </Badge>
                      )}
                    </div>

                    <CardTitle className="text-lg leading-snug">{item.title}</CardTitle>

                    <CardDescription className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                      {safeUrl && (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                        >
                          <Globe className="h-3.5 w-3.5" />
                          {item.source_name || "View source"}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {item.organizer && (
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="h-3.5 w-3.5" />
                          {item.organizer}
                        </span>
                      )}
                      {item.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {item.location}
                        </span>
                      )}
                      {item.deadline && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          Due {formatDate(item.deadline)}
                        </span>
                      )}
                      <span>Collected {formatDate(item.created_at)}</span>
                    </CardDescription>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setExpandedId(isExpanded ? null : item.id)}
                    className="shrink-0"
                  >
                    {isExpanded ? (
                      <>
                        Collapse
                        <ChevronUp className="h-4 w-4" />
                      </>
                    ) : (
                      <>
                        {isPending ? "Review & Edit" : "View Details"}
                        <ChevronDown className="h-4 w-4" />
                      </>
                    )}
                  </Button>
                </div>
              </CardHeader>

              {isExpanded && (
                <CardContent className="border-t border-border pt-5 space-y-5">
                  {/* Side-by-side raw snippet vs editable AI summary */}
                  <div className="grid gap-4 lg:grid-cols-2">
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        <FileText className="h-3.5 w-3.5" />
                        Raw Scraped Snippet
                      </div>
                      <div className="max-h-64 overflow-y-auto rounded-xl border border-border bg-muted/50 p-3.5 text-xs leading-relaxed text-foreground whitespace-pre-wrap font-mono">
                        {item.raw_content || "No raw content captured."}
                      </div>
                      {item.ai_tags && item.ai_tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {item.ai_tags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-md bg-secondary px-2 py-0.5 text-[11px] font-medium text-secondary-foreground"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label
                        htmlFor={`summary-${item.id}`}
                        className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-primary" />
                        Editable AI Summary
                      </Label>
                      <Textarea
                        id={`summary-${item.id}`}
                        rows={8}
                        disabled={!isPending || isBusy}
                        value={draft.edited_summary}
                        onChange={(e) =>
                          updateDraft(item.id, { edited_summary: e.target.value })
                        }
                        className="min-h-[180px] leading-relaxed"
                      />
                    </div>
                  </div>

                  {/* Editable metadata */}
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 rounded-xl border border-border bg-background/50 p-4">
                    <div className="space-y-1.5 sm:col-span-2 lg:col-span-2">
                      <Label htmlFor={`title-${item.id}`}>Title</Label>
                      <Input
                        id={`title-${item.id}`}
                        disabled={!isPending || isBusy}
                        value={draft.title}
                        onChange={(e) => updateDraft(item.id, { title: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor={`cat-${item.id}`}>Category</Label>
                      <select
                        id={`cat-${item.id}`}
                        disabled={!isPending || isBusy}
                        value={draft.category_id}
                        onChange={(e) => updateDraft(item.id, { category_id: e.target.value })}
                        className={selectClassName}
                      >
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor={`organizer-${item.id}`}>Organizer</Label>
                      <Input
                        id={`organizer-${item.id}`}
                        disabled={!isPending || isBusy}
                        value={draft.organizer}
                        onChange={(e) => updateDraft(item.id, { organizer: e.target.value })}
                        placeholder="Organization / branch"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor={`location-${item.id}`}>Location</Label>
                      <Input
                        id={`location-${item.id}`}
                        disabled={!isPending || isBusy}
                        value={draft.location}
                        onChange={(e) => updateDraft(item.id, { location: e.target.value })}
                        placeholder="City / Online"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor={`deadline-${item.id}`}>Deadline</Label>
                      <Input
                        id={`deadline-${item.id}`}
                        type="date"
                        disabled={!isPending || isBusy}
                        value={draft.deadline}
                        onChange={(e) => updateDraft(item.id, { deadline: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor={`event-date-${item.id}`}>Event Date</Label>
                      <Input
                        id={`event-date-${item.id}`}
                        type="date"
                        disabled={!isPending || isBusy}
                        value={draft.event_date}
                        onChange={(e) => updateDraft(item.id, { event_date: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor={`notes-${item.id}`}>Reviewer Notes</Label>
                      <Input
                        id={`notes-${item.id}`}
                        disabled={!isPending || isBusy}
                        value={draft.reviewer_notes}
                        onChange={(e) =>
                          updateDraft(item.id, { reviewer_notes: e.target.value })
                        }
                        placeholder="Reason for edits, approval, or rejection..."
                      />
                    </div>
                    {isPending && (
                      <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2 sm:col-span-2 lg:col-span-3">
                        <Label htmlFor={`featured-${item.id}`} className="cursor-pointer text-sm">
                          Feature this opportunity on the homepage after publishing
                        </Label>
                        <Switch
                          id={`featured-${item.id}`}
                          disabled={isBusy}
                          checked={draft.is_featured}
                          onCheckedChange={(checked) =>
                            updateDraft(item.id, { is_featured: checked })
                          }
                        />
                      </div>
                    )}
                  </div>

                  {/* Review actions */}
                  {isPending ? (
                    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => handleReject(item)}
                        disabled={isBusy}
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      >
                        {isBusy && busyAction === "reject" ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <XCircle className="h-4 w-4" />
                        )}
                        Reject
                      </Button>
                      <Button
                        type="button"
                        onClick={() => handleApprove(item)}
                        disabled={isBusy}
                      >
                        {isBusy && busyAction === "approve" ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4" />
                        )}
                        Approve &amp; Publish
                      </Button>
                    </div>
                  ) : (
                    item.reviewed_at && (
                      <p className="text-xs text-muted-foreground">
                        Reviewed on {formatDate(item.reviewed_at, "long")}
                        {item.reviewer_notes ? ` — "${item.reviewer_notes}"` : ""}
                      </p>
                    )
                  )}
                </CardContent>
              )}
            </Card>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Human Verification Queue
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review AI-extracted summaries side by side with raw scraped text before publishing to students.
        </p>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(val) => {
          const next = val as QueueStatus;
          setActiveTab(next);
          setExpandedId(items.find((i) => i.status === next)?.id ?? null);
        }}
      >
        <TabsList>
          <TabsTrigger value="pending" className="gap-1.5">
            Pending
            <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300 tabular-nums">
              {counts.pending}
            </span>
          </TabsTrigger>
          <TabsTrigger value="approved" className="gap-1.5">
            Approved
            <span className="text-xs opacity-70 tabular-nums">({counts.approved})</span>
          </TabsTrigger>
          <TabsTrigger value="rejected" className="gap-1.5">
            Rejected
            <span className="text-xs opacity-70 tabular-nums">({counts.rejected})</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending">{renderList("pending")}</TabsContent>
        <TabsContent value="approved">{renderList("approved")}</TabsContent>
        <TabsContent value="rejected">{renderList("rejected")}</TabsContent>
      </Tabs>
    </div>
  );
}
