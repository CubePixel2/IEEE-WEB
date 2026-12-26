"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Plus,
  Pencil,
  Trash2,
  ExternalLink,
  Play,
  Loader2,
  Globe,
  CheckCircle2,
  XCircle,
  Clock,
  CircleDashed,
} from "lucide-react";
import { formatDate, getSafeExternalUrl } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label, Switch } from "@/components/ui/controls";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type {
  Category,
  DataSource,
  ScrapeFrequency,
  SourceStatus,
  SourceType,
  UserRole,
} from "@/types/database";

interface SourcesManagerProps {
  initialSources: DataSource[];
  categories: Category[];
  userRole: UserRole;
}

interface SourceFormState {
  name: string;
  url: string;
  category_id: string;
  source_type: SourceType;
  scrape_frequency: ScrapeFrequency;
  is_active: boolean;
}

const selectClassName =
  "flex h-10 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

function emptySourceForm(defaultCatId: string): SourceFormState {
  return {
    name: "",
    url: "",
    category_id: defaultCatId,
    source_type: "webpage",
    scrape_frequency: "daily",
    is_active: true,
  };
}

function sourceStatusBadge(status: SourceStatus) {
  switch (status) {
    case "success":
      return (
        <Badge variant="success">
          <CheckCircle2 className="h-3 w-3" />
          Success
        </Badge>
      );
    case "error":
      return (
        <Badge variant="destructive">
          <XCircle className="h-3 w-3" />
          Error
        </Badge>
      );
    case "running":
      return (
        <Badge variant="warning">
          <Clock className="h-3 w-3" />
          Running
        </Badge>
      );
    default:
      return (
        <Badge variant="secondary">
          <CircleDashed className="h-3 w-3" />
          Never
        </Badge>
      );
  }
}

export function SourcesManager({
  initialSources,
  categories,
  userRole,
}: SourcesManagerProps) {
  const router = useRouter();
  const isAdmin = userRole === "admin";
  const defaultCatId = categories[0]?.id ?? "";

  const [sources, setSources] = React.useState<DataSource[]>(initialSources);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingSource, setEditingSource] = React.useState<DataSource | null>(null);
  const [form, setForm] = React.useState<SourceFormState>(() => emptySourceForm(defaultCatId));
  const [saving, setSaving] = React.useState(false);

  const [togglingId, setTogglingId] = React.useState<string | null>(null);
  const [scrapingId, setScrapingId] = React.useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<DataSource | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const openCreate = () => {
    setEditingSource(null);
    setForm(emptySourceForm(defaultCatId));
    setDialogOpen(true);
  };

  const openEdit = (source: DataSource) => {
    setEditingSource(source);
    setForm({
      name: source.name,
      url: source.url,
      category_id: source.category_id ?? "",
      source_type: source.source_type,
      scrape_frequency: source.scrape_frequency,
      is_active: source.is_active,
    });
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!form.name.trim() || !form.url.trim()) {
      toast.error("Source name and URL are required.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        url: form.url.trim(),
        category_id: form.category_id || null,
        source_type: form.source_type,
        scrape_frequency: form.scrape_frequency,
        is_active: form.is_active,
      };
      const endpoint = editingSource ? `/api/sources/${editingSource.id}` : "/api/sources";
      const method = editingSource ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || "Failed to save data source");
      }

      const saved = (body.data ?? body.source ?? body) as DataSource;
      const cat = categories.find((c) => c.id === saved.category_id) ?? null;
      const hydrated: DataSource = {
        ...saved,
        categories:
          saved.categories ??
          (cat ? { id: cat.id, name: cat.name, slug: cat.slug, color: cat.color } : null),
      };

      if (editingSource) {
        setSources((prev) => prev.map((s) => (s.id === editingSource.id ? hydrated : s)));
        toast.success("Data source updated");
      } else {
        setSources((prev) => [hydrated, ...prev]);
        toast.success("Data source added");
      }

      setDialogOpen(false);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save source");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (source: DataSource) => {
    const next = !source.is_active;
    setTogglingId(source.id);
    try {
      const res = await fetch(`/api/sources/${source.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: next }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || "Failed to toggle source");
      }
      setSources((prev) =>
        prev.map((s) => (s.id === source.id ? { ...s, is_active: next } : s))
      );
      toast.success(next ? `${source.name} activated` : `${source.name} paused`);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update source");
    } finally {
      setTogglingId(null);
    }
  };

  const handleScrapeNow = async (source: DataSource) => {
    setScrapingId(source.id);
    setSources((prev) =>
      prev.map((s) => (s.id === source.id ? { ...s, last_status: "running" } : s))
    );
    try {
      const res = await fetch("/api/pipeline/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceId: source.id }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || "Scrape failed");
      }

      const queued = body.items_queued ?? body.summary?.items_queued ?? 0;
      const found = body.items_found ?? body.summary?.items_found ?? 0;
      toast.success(`Scraped ${source.name}: ${found} found, ${queued} queued for review`);

      setSources((prev) =>
        prev.map((s) =>
          s.id === source.id
            ? {
                ...s,
                last_status: "success",
                last_scraped_at: new Date().toISOString(),
                last_error: null,
              }
            : s
        )
      );
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Pipeline run failed";
      toast.error(message);
      setSources((prev) =>
        prev.map((s) =>
          s.id === source.id
            ? { ...s, last_status: "error", last_error: message }
            : s
        )
      );
    } finally {
      setScrapingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/sources/${deleteTarget.id}`, { method: "DELETE" });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || "Failed to delete data source");
      }
      setSources((prev) => prev.filter((s) => s.id !== deleteTarget.id));
      toast.success("Data source deleted");
      setDeleteTarget(null);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete source");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Data Sources
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage IEEE portals, RSS feeds, and websites scanned by the Firecrawl + Gemini pipeline.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Data Source
        </Button>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Type / Freq</th>
                <th className="px-4 py-3">Last Run</th>
                <th className="px-4 py-3">Active</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sources.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <Globe className="h-8 w-8 text-muted-foreground" />
                      <p className="font-medium text-foreground">No data sources configured</p>
                      <p className="text-xs text-muted-foreground">
                        Add an IEEE Kerala page, scholarship portal, or RSS feed to begin monitoring.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                sources.map((source) => {
                  const safeUrl = getSafeExternalUrl(source.url);
                  return (
                    <tr key={source.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3.5 max-w-sm">
                        <div className="space-y-1 min-w-0">
                          <p className="font-medium text-foreground">{source.name}</p>
                          {safeUrl ? (
                            <a
                              href={safeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-primary hover:underline max-w-full truncate"
                            >
                              <span className="truncate">{source.url}</span>
                              <ExternalLink className="h-3 w-3 shrink-0" />
                            </a>
                          ) : (
                            <p className="text-xs text-muted-foreground truncate">{source.url}</p>
                          )}
                          {source.categories && (
                            <p className="text-[11px] text-muted-foreground">
                              Default category: {source.categories.name}
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex flex-col gap-1 items-start">
                          <Badge variant="outline" className="uppercase text-[10px]">
                            {source.source_type}
                          </Badge>
                          <span className="text-xs capitalize text-muted-foreground">
                            {source.scrape_frequency}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="space-y-1">
                          {sourceStatusBadge(source.last_status)}
                          <p className="text-[11px] text-muted-foreground">
                            {formatDate(source.last_scraped_at)}
                          </p>
                          {source.last_error && (
                            <p
                              className="text-[11px] text-destructive max-w-[200px] truncate"
                              title={source.last_error}
                            >
                              {source.last_error}
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <Switch
                          checked={source.is_active}
                          disabled={togglingId === source.id}
                          onCheckedChange={() => handleToggleActive(source)}
                          aria-label={`Toggle ${source.name} active state`}
                        />
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleScrapeNow(source)}
                            disabled={scrapingId === source.id}
                          >
                            {scrapingId === source.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Play className="h-3.5 w-3.5" />
                            )}
                            Scrape Now
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => openEdit(source)}
                            aria-label={`Edit ${source.name}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <span
                            title={
                              isAdmin
                                ? "Delete data source"
                                : "Only administrators can delete data sources"
                            }
                          >
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => setDeleteTarget(source)}
                              disabled={!isAdmin}
                              aria-label={`Delete ${source.name}`}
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
      </Card>

      {/* Add / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingSource ? "Edit Data Source" : "Add Data Source"}</DialogTitle>
            <DialogDescription>
              Configure an external feed or webpage for automated opportunity extraction.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="src-name">Source Name *</Label>
              <Input
                id="src-name"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="IEEE Kerala Section News"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="src-url">URL *</Label>
              <Input
                id="src-url"
                type="url"
                required
                value={form.url}
                onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))}
                placeholder="https://ieeekerala.org/events"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="src-cat">Default Category</Label>
              <select
                id="src-cat"
                value={form.category_id}
                onChange={(e) => setForm((f) => ({ ...f, category_id: e.target.value }))}
                className={selectClassName}
              >
                <option value="">Let AI classify automatically</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="src-type">Source Type</Label>
                <select
                  id="src-type"
                  value={form.source_type}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, source_type: e.target.value as SourceType }))
                  }
                  className={selectClassName}
                >
                  <option value="webpage">Webpage</option>
                  <option value="rss">RSS Feed</option>
                  <option value="portal">Portal</option>
                  <option value="social">Social</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="src-freq">Scrape Frequency</Label>
                <select
                  id="src-freq"
                  value={form.scrape_frequency}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      scrape_frequency: e.target.value as ScrapeFrequency,
                    }))
                  }
                  className={selectClassName}
                >
                  <option value="hourly">Hourly</option>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="manual">Manual only</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border bg-muted/40 px-4 py-3">
              <div>
                <Label htmlFor="src-active" className="cursor-pointer">
                  Active monitoring
                </Label>
                <p className="text-xs text-muted-foreground">
                  Include this source in automated pipeline runs.
                </p>
              </div>
              <Switch
                id="src-active"
                checked={form.is_active}
                onCheckedChange={(checked) => setForm((f) => ({ ...f, is_active: checked }))}
              />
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
                {editingSource ? "Save Changes" : "Add Source"}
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
            <DialogTitle>Delete Data Source</DialogTitle>
            <DialogDescription>
              Remove <span className="font-medium text-foreground">{deleteTarget?.name}</span> from
              your collection pipeline? Previously collected items will remain intact.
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
              Delete Source
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
