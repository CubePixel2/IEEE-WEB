"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  ExternalLink,
  Star,
  Loader2,
  Globe,
  Eye,
  EyeOff,
  Briefcase,
} from "lucide-react";
import { hasMinRole } from "@/lib/rbac";
import { cn, formatDate, getSafeExternalUrl } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Label, Switch } from "@/components/ui/controls";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  CATEGORY_STYLE_MAP,
  type Category,
  type Opportunity,
  type OpportunityStatus,
  type UserRole,
} from "@/types/database";

interface OpportunitiesManagerProps {
  initialOpportunities: Opportunity[];
  categories: Category[];
  userRole: UserRole;
}

interface FormState {
  title: string;
  category_id: string;
  status: OpportunityStatus;
  summary: string;
  full_content: string;
  source_url: string;
  source_name: string;
  organizer: string;
  location: string;
  deadline: string;
  event_date: string;
  tags: string;
  is_featured: boolean;
}

function toDateInputValue(val: string | null | undefined): string {
  if (!val) return "";
  return val.slice(0, 10);
}

function buildEmptyForm(defaultCategoryId: string): FormState {
  return {
    title: "",
    category_id: defaultCategoryId,
    status: "draft",
    summary: "",
    full_content: "",
    source_url: "",
    source_name: "",
    organizer: "",
    location: "",
    deadline: "",
    event_date: "",
    tags: "",
    is_featured: false,
  };
}

function statusBadge(status: OpportunityStatus) {
  switch (status) {
    case "published":
      return <Badge variant="success">Published</Badge>;
    case "pending":
      return <Badge variant="warning">Pending</Badge>;
    case "rejected":
      return <Badge variant="destructive">Rejected</Badge>;
    default:
      return <Badge variant="secondary">Draft</Badge>;
  }
}

const selectClassName =
  "flex h-10 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

export function OpportunitiesManager({
  initialOpportunities,
  categories,
  userRole,
}: OpportunitiesManagerProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const canDelete = hasMinRole(userRole, "tech");
  const defaultCategoryId = categories[0]?.id ?? "";

  const [opportunities, setOpportunities] = React.useState<Opportunity[]>(initialOpportunities);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const [categoryFilter, setCategoryFilter] = React.useState<string>("all");

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingItem, setEditingItem] = React.useState<Opportunity | null>(null);
  const [form, setForm] = React.useState<FormState>(() => buildEmptyForm(defaultCategoryId));
  const [saving, setSaving] = React.useState(false);

  const [togglingId, setTogglingId] = React.useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<Opportunity | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  // Open create dialog if ?new=1
  React.useEffect(() => {
    if (searchParams.get("new") === "1") {
      setEditingItem(null);
      setForm(buildEmptyForm(defaultCategoryId));
      setDialogOpen(true);
    }
  }, [searchParams, defaultCategoryId]);

  const filtered = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return opportunities.filter((opp) => {
      if (statusFilter !== "all" && opp.status !== statusFilter) return false;
      if (categoryFilter !== "all" && opp.category_id !== categoryFilter) return false;
      if (!q) return true;
      return (
        opp.title.toLowerCase().includes(q) ||
        opp.summary.toLowerCase().includes(q) ||
        (opp.organizer ?? "").toLowerCase().includes(q) ||
        (opp.source_name ?? "").toLowerCase().includes(q) ||
        opp.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [opportunities, searchQuery, statusFilter, categoryFilter]);

  const openCreate = () => {
    setEditingItem(null);
    setForm(buildEmptyForm(defaultCategoryId));
    setDialogOpen(true);
  };

  const openEdit = (opp: Opportunity) => {
    setEditingItem(opp);
    setForm({
      title: opp.title,
      category_id: opp.category_id,
      status: opp.status,
      summary: opp.summary,
      full_content: opp.full_content ?? "",
      source_url: opp.source_url ?? "",
      source_name: opp.source_name ?? "",
      organizer: opp.organizer ?? "",
      location: opp.location ?? "",
      deadline: toDateInputValue(opp.deadline),
      event_date: toDateInputValue(opp.event_date),
      tags: (opp.tags ?? []).join(", "),
      is_featured: opp.is_featured,
    });
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!form.title.trim() || !form.summary.trim() || !form.category_id) {
      toast.error("Title, category, and summary are required.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        category_id: form.category_id,
        status: form.status,
        summary: form.summary.trim(),
        full_content: form.full_content.trim() || form.summary.trim(),
        source_url: form.source_url.trim() || null,
        source_name: form.source_name.trim() || null,
        organizer: form.organizer.trim() || null,
        location: form.location.trim() || null,
        deadline: form.deadline || null,
        event_date: form.event_date || null,
        tags: form.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        is_featured: form.is_featured,
      };

      const url = editingItem ? `/api/opportunities/${editingItem.id}` : "/api/opportunities";
      const method = editingItem ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || `Failed to save opportunity (${res.status})`);
      }

      const saved = (body.data ?? body.opportunity ?? body) as Opportunity;
      const catObj = categories.find((c) => c.id === saved.category_id) ?? null;
      const hydrated: Opportunity = {
        ...saved,
        categories: saved.categories ?? (catObj ? { id: catObj.id, name: catObj.name, slug: catObj.slug, color: catObj.color, icon: catObj.icon } : null),
      };

      if (editingItem) {
        setOpportunities((prev) => prev.map((item) => (item.id === editingItem.id ? hydrated : item)));
        toast.success("Opportunity updated");
      } else {
        setOpportunities((prev) => [hydrated, ...prev]);
        toast.success("Opportunity created");
      }

      setDialogOpen(false);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save opportunity");
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (opp: Opportunity) => {
    const nextStatus: OpportunityStatus = opp.status === "published" ? "draft" : "published";
    setTogglingId(opp.id);
    try {
      const res = await fetch(`/api/opportunities/${opp.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || "Failed to update status");
      }
      setOpportunities((prev) =>
        prev.map((item) =>
          item.id === opp.id
            ? {
                ...item,
                status: nextStatus,
                published_at:
                  nextStatus === "published" ? item.published_at ?? new Date().toISOString() : item.published_at,
              }
            : item
        )
      );
      toast.success(nextStatus === "published" ? "Opportunity published" : "Moved to draft");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to toggle publish state");
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/opportunities/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || "Failed to delete opportunity");
      }
      setOpportunities((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      toast.success("Opportunity deleted");
      setDeleteTarget(null);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete opportunity");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Opportunities
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create, edit, publish, and feature verified listings across all categories.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          New Opportunity
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4 flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search title, organizer, source, or tag..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
              aria-label="Search opportunities"
            />
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className={cn(selectClassName, "sm:w-40")}
              aria-label="Filter by status"
            >
              <option value="all">All statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="pending">Pending</option>
              <option value="rejected">Rejected</option>
            </select>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className={cn(selectClassName, "sm:w-52")}
              aria-label="Filter by category"
            >
              <option value="all">All categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-3">Opportunity</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 whitespace-nowrap">Deadline</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Briefcase className="h-8 w-8 text-muted-foreground" />
                      <p className="font-medium text-foreground">No opportunities found</p>
                      <p className="text-xs text-muted-foreground">
                        Try adjusting your filters or create a new opportunity.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((opp) => {
                  const catSlug = opp.categories?.slug ?? "";
                  const catStyle = CATEGORY_STYLE_MAP[catSlug];
                  const safeUrl = getSafeExternalUrl(opp.source_url);
                  return (
                    <tr key={opp.id} className="transition-colors hover:bg-muted/30">
                      <td className="px-4 py-3.5 max-w-sm">
                        <div className="flex items-start gap-2">
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-1.5">
                              {opp.is_featured && (
                                <Star
                                  className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-500"
                                  aria-label="Featured"
                                />
                              )}
                              <span className="font-medium text-foreground line-clamp-1">
                                {opp.title}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                              {opp.organizer && <span>{opp.organizer}</span>}
                              {safeUrl && (
                                <a
                                  href={safeUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-primary hover:underline"
                                >
                                  <Globe className="h-3 w-3" />
                                  {opp.source_name || "Source"}
                                  <ExternalLink className="h-2.5 w-2.5" />
                                </a>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
                            catStyle?.badgeBg ?? "bg-secondary",
                            catStyle?.badgeText ?? "text-secondary-foreground"
                          )}
                        >
                          {opp.categories?.name ?? "Uncategorized"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">{statusBadge(opp.status)}</td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-xs text-muted-foreground tabular-nums">
                        {formatDate(opp.deadline)}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleTogglePublish(opp)}
                            disabled={togglingId === opp.id}
                            title={
                              opp.status === "published" ? "Unpublish to draft" : "Publish live"
                            }
                          >
                            {togglingId === opp.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : opp.status === "published" ? (
                              <EyeOff className="h-3.5 w-3.5" />
                            ) : (
                              <Eye className="h-3.5 w-3.5" />
                            )}
                            <span className="hidden xl:inline">
                              {opp.status === "published" ? "Unpublish" : "Publish"}
                            </span>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => openEdit(opp)}
                            aria-label={`Edit ${opp.title}`}
                            title="Edit opportunity"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <span
                            title={
                              canDelete
                                ? "Delete opportunity"
                                : "Only Tech, Admin, or Dev roles can delete opportunities"
                            }
                          >
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => setDeleteTarget(opp)}
                              disabled={!canDelete}
                              aria-label={`Delete ${opp.title}`}
                              className="text-muted-foreground hover:text-destructive disabled:opacity-40"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </span>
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
          Showing {filtered.length} of {opportunities.length} opportunities
        </div>
      </Card>

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              {editingItem ? "Edit Opportunity" : "Create Opportunity"}
            </DialogTitle>
            <DialogDescription>
              Fields marked with * are required. Published opportunities appear immediately on the public hub.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="opp-title">Title *</Label>
                <Input
                  id="opp-title"
                  required
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="e.g. IEEE PES Kerala Chapter Student Congress 2026"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="opp-category">Category *</Label>
                <select
                  id="opp-category"
                  required
                  value={form.category_id}
                  onChange={(e) => setForm((f) => ({ ...f, category_id: e.target.value }))}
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
                <Label htmlFor="opp-status">Status *</Label>
                <select
                  id="opp-status"
                  value={form.status}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, status: e.target.value as OpportunityStatus }))
                  }
                  className={selectClassName}
                >
                  <option value="draft">Draft</option>
                  <option value="pending">Pending</option>
                  <option value="published">Published</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="opp-summary">Summary *</Label>
                <Textarea
                  id="opp-summary"
                  required
                  rows={3}
                  value={form.summary}
                  onChange={(e) => setForm((f) => ({ ...f, summary: e.target.value }))}
                  placeholder="Concise 2-3 sentence student-friendly overview..."
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="opp-content">Full Content (Markdown supported)</Label>
                <Textarea
                  id="opp-content"
                  rows={5}
                  value={form.full_content}
                  onChange={(e) => setForm((f) => ({ ...f, full_content: e.target.value }))}
                  placeholder="Eligibility, benefits, schedule, how to apply..."
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="opp-source-url">Source URL</Label>
                <Input
                  id="opp-source-url"
                  type="url"
                  value={form.source_url}
                  onChange={(e) => setForm((f) => ({ ...f, source_url: e.target.value }))}
                  placeholder="https://ieeekerala.org/..."
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="opp-source-name">Source Name</Label>
                <Input
                  id="opp-source-name"
                  value={form.source_name}
                  onChange={(e) => setForm((f) => ({ ...f, source_name: e.target.value }))}
                  placeholder="IEEE Kerala Section"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="opp-organizer">Organizer</Label>
                <Input
                  id="opp-organizer"
                  value={form.organizer}
                  onChange={(e) => setForm((f) => ({ ...f, organizer: e.target.value }))}
                  placeholder="IEEE PES Kerala Chapter"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="opp-location">Location</Label>
                <Input
                  id="opp-location"
                  value={form.location}
                  onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                  placeholder="Kochi, Kerala / Online"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="opp-deadline">Application Deadline</Label>
                <Input
                  id="opp-deadline"
                  type="date"
                  value={form.deadline}
                  onChange={(e) => setForm((f) => ({ ...f, deadline: e.target.value }))}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="opp-event-date">Event Date</Label>
                <Input
                  id="opp-event-date"
                  type="date"
                  value={form.event_date}
                  onChange={(e) => setForm((f) => ({ ...f, event_date: e.target.value }))}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="opp-tags">Tags (comma-separated)</Label>
                <Input
                  id="opp-tags"
                  value={form.tags}
                  onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))}
                  placeholder="ieee, power-energy, scholarship, kerala"
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-border bg-muted/40 px-4 py-3 sm:col-span-2">
                <div className="space-y-0.5">
                  <Label htmlFor="opp-featured" className="cursor-pointer">
                    Featured Opportunity
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Highlight this listing in the hero spotlight section.
                  </p>
                </div>
                <Switch
                  id="opp-featured"
                  checked={form.is_featured}
                  onCheckedChange={(checked) => setForm((f) => ({ ...f, is_featured: checked }))}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editingItem ? "Save Changes" : "Create Opportunity"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Opportunity</DialogTitle>
            <DialogDescription>
              This action permanently deletes{" "}
              <span className="font-medium text-foreground">{deleteTarget?.title}</span>. This
              cannot be undone.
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
              onClick={handleConfirmDelete}
              disabled={deleting}
            >
              {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
              Delete permanently
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
