"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  Loader2,
  Pencil,
  Plus,
  Quote,
  Star,
  Trash2,
} from "lucide-react";
import type { SuccessStory } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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

interface StoryDraft {
  student_name: string;
  college: string;
  achievement: string;
  quote: string;
  is_featured: boolean;
  is_published: boolean;
  display_order: number;
}

const EMPTY_DRAFT: StoryDraft = {
  student_name: "",
  college: "",
  achievement: "",
  quote: "",
  is_featured: false,
  is_published: true,
  display_order: 0,
};

export function StoriesManager({
  initialStories,
}: {
  initialStories: SuccessStory[];
}) {
  const [stories, setStories] = React.useState<SuccessStory[]>(initialStories);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<SuccessStory | null>(null);
  const [draft, setDraft] = React.useState<StoryDraft>(EMPTY_DRAFT);
  const [saving, setSaving] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setDraft({ ...EMPTY_DRAFT, display_order: stories.length + 1 });
    setDialogOpen(true);
  };

  const openEdit = (story: SuccessStory) => {
    setEditing(story);
    setDraft({
      student_name: story.student_name,
      college: story.college,
      achievement: story.achievement,
      quote: story.quote,
      is_featured: story.is_featured,
      is_published: story.is_published,
      display_order: story.display_order,
    });
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const endpoint = editing ? `/api/stories/${editing.id}` : "/api/stories";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const json = (await res.json().catch(() => null)) as {
        item?: SuccessStory;
        error?: string;
      } | null;

      if (!res.ok || !json?.item) {
        throw new Error(json?.error || "Failed to save story.");
      }

      if (editing) {
        setStories((prev) =>
          prev.map((s) => (s.id === json.item!.id ? json.item! : s))
        );
        toast.success("Success story updated");
      } else {
        setStories((prev) => [json.item!, ...prev]);
        toast.success("Success story added");
      }
      setDialogOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save story.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (story: SuccessStory) => {
    if (!window.confirm(`Delete story from "${story.student_name}"?`)) return;
    setDeletingId(story.id);
    try {
      const res = await fetch(`/api/stories/${story.id}`, { method: "DELETE" });
      if (!res.ok) {
        throw new Error("Could not delete story.");
      }
      setStories((prev) => prev.filter((s) => s.id !== story.id));
      toast.success("Story deleted");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setDeletingId(null);
    }
  };

  const togglePublished = async (story: SuccessStory) => {
    const next = !story.is_published;
    try {
      const res = await fetch(`/api/stories/${story.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_published: next }),
      });
      const json = (await res.json().catch(() => null)) as {
        item?: SuccessStory;
      } | null;
      if (!res.ok || !json?.item) throw new Error("Update failed");
      setStories((prev) => prev.map((s) => (s.id === story.id ? json.item! : s)));
      toast.success(next ? "Story published" : "Story hidden");
    } catch {
      toast.error("Could not update visibility.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Success Stories
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage student testimonials displayed on the Homepage and /success-stories page.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Story
        </Button>
      </div>

      {stories.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <Quote className="h-8 w-8 text-muted-foreground/50" />
            <p className="mt-3 text-sm font-semibold text-foreground">
              No stories yet
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Add student testimonials to showcase real opportunities won.
            </p>
            <Button onClick={openCreate} size="sm" className="mt-4">
              <Plus className="h-4 w-4" />
              Add First Story
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {stories.map((story) => (
            <Card key={story.id} className="flex flex-col">
              <CardContent className="flex flex-1 flex-col justify-between gap-4 p-5">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant={story.is_published ? "success" : "secondary"}>
                        {story.is_published ? "Published" : "Hidden"}
                      </Badge>
                      {story.is_featured && (
                        <Badge variant="warning">
                          <Star className="h-3 w-3 fill-current" />
                          Featured
                        </Badge>
                      )}
                    </div>
                    {story.achievement && (
                      <Badge variant="outline" className="text-[11px]">
                        {story.achievement}
                      </Badge>
                    )}
                  </div>

                  <p className="text-sm leading-relaxed text-foreground/90">
                    &ldquo;{story.quote}&rdquo;
                  </p>
                </div>

                <div className="space-y-3 border-t border-border pt-3">
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {story.student_name}
                    </p>
                    <p className="text-xs text-muted-foreground">{story.college}</p>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Switch
                        checked={story.is_published}
                        onCheckedChange={() => void togglePublished(story)}
                        aria-label={`Toggle published for ${story.student_name}`}
                      />
                      <span>Visible</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => openEdit(story)}
                        aria-label={`Edit ${story.student_name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        disabled={deletingId === story.id}
                        onClick={() => void handleDelete(story)}
                        aria-label={`Delete ${story.student_name}`}
                      >
                        {deletingId === story.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit Success Story" : "Add Success Story"}
            </DialogTitle>
            <DialogDescription>
              Keep testimonials concise (1–2 lines) and authentic.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="story-name">Student Name</Label>
                <Input
                  id="story-name"
                  required
                  value={draft.student_name}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, student_name: e.target.value }))
                  }
                  placeholder="e.g. Ananya Nair"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="story-college">College</Label>
                <Input
                  id="story-college"
                  required
                  value={draft.college}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, college: e.target.value }))
                  }
                  placeholder="e.g. CET Trivandrum"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="story-achievement">Achievement (optional)</Label>
                <Input
                  id="story-achievement"
                  value={draft.achievement}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, achievement: e.target.value }))
                  }
                  placeholder="Scholarship / Internship / Event"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="story-order">Display Order</Label>
                <Input
                  id="story-order"
                  type="number"
                  min={0}
                  max={999}
                  value={draft.display_order}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      display_order: Number(e.target.value) || 0,
                    }))
                  }
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="story-quote">Short Message</Label>
              <Textarea
                id="story-quote"
                required
                rows={3}
                value={draft.quote}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, quote: e.target.value }))
                }
                placeholder="1–2 lines describing how the platform helped them..."
              />
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-1">
              <div className="flex items-center gap-2">
                <Switch
                  id="story-published"
                  checked={draft.is_published}
                  onCheckedChange={(v) =>
                    setDraft((d) => ({ ...d, is_published: v }))
                  }
                />
                <Label htmlFor="story-published">Published</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="story-featured"
                  checked={draft.is_featured}
                  onCheckedChange={(v) =>
                    setDraft((d) => ({ ...d, is_featured: v }))
                  }
                />
                <Label htmlFor="story-featured">Featured</Label>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editing ? "Save Changes" : "Add Story"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
