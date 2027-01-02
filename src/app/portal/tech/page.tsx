import type { Metadata } from "next";
import { Suspense } from "react";
import { Wrench } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getInstinctSettings } from "@/lib/instinct/settings";
import { RoleGuard } from "@/components/portal/role-guard";
import { TechStudio } from "@/components/portal/tech-studio";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/input";
import type { Category, Opportunity, RoleAnnouncement, SuccessStory } from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tech Content Studio | IEEE Kerala Hub",
};

export default async function TechPortalPage() {
  return (
    <RoleGuard minRole="tech" nextPath="/portal/tech" pageTitle="Tech Content Studio">
      {async (session) => {
        const supabase = await createClient();
        const [opportunitiesRes, categoriesRes, announcementsRes, storiesRes, instinctSettings] =
          await Promise.all([
            supabase
              .from("opportunities")
              .select("*, categories(id, name, slug, color, icon)")
              .order("created_at", { ascending: false }),
            supabase.from("categories").select("*").order("display_order", { ascending: true }),
            supabase
              .from("role_announcements")
              .select("*")
              .order("is_pinned", { ascending: false })
              .order("created_at", { ascending: false })
              .limit(20),
            supabase
              .from("success_stories")
              .select("*")
              .order("is_featured", { ascending: false })
              .order("display_order", { ascending: true })
              .order("created_at", { ascending: false }),
            getInstinctSettings(),
          ]);

        return (
          <div className="space-y-6">
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="bg-amber-600 text-white hover:bg-amber-600">
                  <Wrench className="h-3 w-3" />
                  Tech Team Studio
                </Badge>
                <Badge variant="outline">Create · Edit · Delete</Badge>
              </div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Content Management Studio
              </h1>
              <p className="text-sm text-muted-foreground max-w-2xl">
                Full CRUD control over Jobs, Scholarships, Events, Emerging Tech News, and IEEE
                &amp; PES updates — plus role-targeted portal announcements.
              </p>
            </div>

            <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
              <TechStudio
                initialOpportunities={(opportunitiesRes.data ?? []) as Opportunity[]}
                categories={(categoriesRes.data ?? []) as Category[]}
                initialAnnouncements={(announcementsRes.data ?? []) as RoleAnnouncement[]}
                initialStories={(storiesRes.data ?? []) as SuccessStory[]}
                userRole={session.profile.role}
                instinctSettings={instinctSettings}
              />
            </Suspense>
          </div>
        );
      }}
    </RoleGuard>
  );
}
