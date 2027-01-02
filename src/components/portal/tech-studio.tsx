"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Briefcase, Loader2, Megaphone, Quote, Send, Sparkles } from "lucide-react";
import { getRoleLevel, ROLE_DEFINITIONS, ROLE_ORDER } from "@/lib/rbac";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Label, Switch } from "@/components/ui/controls";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { OpportunitiesManager } from "@/components/admin/opportunities-manager";
import { StoriesManager } from "@/components/admin/stories-manager";
import { AnnouncementsFeed } from "@/components/portal/announcements-feed";
import { InstinctAssistant } from "@/components/ai/instinct-assistant";
import type { InstinctSettings } from "@/lib/instinct/config";
import type { Category, Opportunity, RoleAnnouncement, SuccessStory, UserRole } from "@/types/database";

interface TechStudioProps {
  initialOpportunities: Opportunity[];
  categories: Category[];
  initialAnnouncements: RoleAnnouncement[];
  initialStories: SuccessStory[];
  userRole: UserRole;
  instinctSettings?: InstinctSettings;
}

const selectClassName =
  "flex h-10 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

export function TechStudio({
  initialOpportunities,
  categories,
  initialAnnouncements,
  initialStories,
  userRole,
  instinctSettings,
}: TechStudioProps) {
  const router = useRouter();
  const [announcements, setAnnouncements] =
    React.useState<RoleAnnouncement[]>(initialAnnouncements);

  const allowedTargetRoles = React.useMemo(
    () => ROLE_ORDER.filter((r) => getRoleLevel(r) <= getRoleLevel(userRole)),
    [userRole]
  );

  const [title, setTitle] = React.useState("");
  const [body, setBody] = React.useState("");
  const [minRole, setMinRole] = React.useState<UserRole>("ieee_member");
  const [tag, setTag] = React.useState("Notice");
  const [isPinned, setIsPinned] = React.useState(false);
  const [actionUrl, setActionUrl] = React.useState("");
  const [actionLabel, setActionLabel] = React.useState("");
  const [posting, setPosting] = React.useState(false);

  const handlePublishAnnouncement = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (title.trim().length < 3 || body.trim().length < 10) {
      toast.error("Provide a title (3+ chars) and body (10+ chars).");
      return;
    }

    setPosting(true);
    try {
      const res = await fetch("/api/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          body: body.trim(),
          min_role: minRole,
          tag: tag.trim() || "Notice",
          is_pinned: isPinned,
          action_url: actionUrl.trim() || null,
          action_label: actionLabel.trim() || null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || `Failed to publish announcement (${res.status})`);
      }

      if (json.item) {
        setAnnouncements((prev) => {
          const next = [json.item as RoleAnnouncement, ...prev];
          return next.sort((a, b) => Number(b.is_pinned) - Number(a.is_pinned));
        });
      }
      setTitle("");
      setBody("");
      setTag("Notice");
      setIsPinned(false);
      setActionUrl("");
      setActionLabel("");
      toast.success("Announcement published");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not publish announcement");
    } finally {
      setPosting(false);
    }
  };

  return (
    <Tabs defaultValue="opportunities" className="space-y-6">
      <TabsList>
        <TabsTrigger value="opportunities" className="gap-2">
          <Briefcase className="h-4 w-4" />
          Content Manager
        </TabsTrigger>
        <TabsTrigger value="stories" className="gap-2">
          <Quote className="h-4 w-4" />
          Success Stories ({initialStories.length})
        </TabsTrigger>
        <TabsTrigger value="announcements" className="gap-2">
          <Megaphone className="h-4 w-4" />
          Role Announcements ({announcements.length})
        </TabsTrigger>
        <TabsTrigger value="assistant" className="gap-2">
          <Sparkles className="h-4 w-4" />
          AI Drafting Assistant
        </TabsTrigger>
      </TabsList>

      <TabsContent value="opportunities" className="mt-0">
        <OpportunitiesManager
          initialOpportunities={initialOpportunities}
          categories={categories}
          userRole={userRole}
        />
      </TabsContent>

      <TabsContent value="stories" className="mt-0">
        <StoriesManager initialStories={initialStories} />
      </TabsContent>

      <TabsContent value="announcements" className="mt-0 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Publish Role Announcement</CardTitle>
            <CardDescription>
              Broadcast updates to Member, PES, Execom, or team portals up to your rank (
              {ROLE_DEFINITIONS[userRole].label}).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePublishAnnouncement} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="ann-title">Title *</Label>
                  <Input
                    id="ann-title"
                    required
                    minLength={3}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Call for Papers: IEEE PES Energy Summit"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ann-role">Target Tier *</Label>
                  <select
                    id="ann-role"
                    value={minRole}
                    onChange={(e) => setMinRole(e.target.value as UserRole)}
                    className={selectClassName}
                  >
                    {allowedTargetRoles.map((r) => (
                      <option key={r} value={r}>
                        {ROLE_DEFINITIONS[r].label} (L{ROLE_DEFINITIONS[r].level}+)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ann-tag">Tag</Label>
                  <Input
                    id="ann-tag"
                    value={tag}
                    onChange={(e) => setTag(e.target.value)}
                    placeholder="Notice, Deadline, Event..."
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2 lg:col-span-4">
                  <Label htmlFor="ann-body">Message *</Label>
                  <Textarea
                    id="ann-body"
                    required
                    minLength={10}
                    rows={3}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder="Write clear instructions, deadlines, or chapter briefing details..."
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="ann-url">Action URL (optional)</Label>
                  <Input
                    id="ann-url"
                    value={actionUrl}
                    onChange={(e) => setActionUrl(e.target.value)}
                    placeholder="/category/scholarships or https://..."
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="ann-label">Action Label (optional)</Label>
                  <Input
                    id="ann-label"
                    value={actionLabel}
                    onChange={(e) => setActionLabel(e.target.value)}
                    placeholder="View Details"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-muted/40 px-4 py-3">
                <div className="flex items-center gap-3">
                  <Switch
                    id="ann-pinned"
                    checked={isPinned}
                    onCheckedChange={setIsPinned}
                  />
                  <Label htmlFor="ann-pinned" className="cursor-pointer">
                    Pin announcement to top of portal feeds
                  </Label>
                </div>

                <Button type="submit" disabled={posting}>
                  {posting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  Publish Announcement
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-3">
          <h2 className="font-display text-lg font-semibold tracking-tight text-foreground">
            Recent Announcements
          </h2>
          <AnnouncementsFeed items={announcements} />
        </div>
      </TabsContent>

      <TabsContent value="assistant" className="mt-0 space-y-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-primary" />
              Tech Team Content Drafting Assistant
            </CardTitle>
            <CardDescription>
              Draft structured Jobs, Scholarships, Events, and News posts, refine summaries, suggest tags,
              or check pending verification items directly with your elevated Tech role scope.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <InstinctAssistant
              variant="panel"
              roleScope={userRole}
              settings={instinctSettings}
            />
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
