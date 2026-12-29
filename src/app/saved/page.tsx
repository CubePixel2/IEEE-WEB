import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Bookmark, Lock } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { checkContentAccess } from "@/lib/subscription";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { SavedOpportunitiesList } from "@/components/public/saved-opportunities-list";
import { Button } from "@/components/ui/button";
import type { Opportunity } from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Saved Opportunities",
  description:
    "View and manage your bookmarked IEEE updates, scholarships, tech events, and jobs.",
};

export default async function SavedPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const items: Opportunity[] = [];
  if (user) {
    const [{ data }, access] = await Promise.all([
      supabase
        .from("bookmarks")
        .select(
          "opportunity_id, created_at, opportunities(*, categories(id, name, slug, color, icon))"
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      checkContentAccess(),
    ]);

    for (const row of data ?? []) {
      const opp = row.opportunities as unknown as Opportunity | null;
      if (!opp || opp.status !== "published") continue;
      items.push(
        access.canViewFull
          ? opp
          : {
              ...opp,
              full_content: "",
              source_url: null,
            }
      );
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main id="main-content" className="bg-liquid-atmosphere flex-1 overflow-x-clip">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-border/70 bg-ieee-grid">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-background/45 via-background/72 to-background"
          />
          <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
            <div className="flex flex-col gap-3 max-w-2xl">
              <div className="liquid-glass-pill inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-primary">
                <Bookmark className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                Personal Bookmarks
              </div>
              <h1 className="font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                Saved Opportunities
              </h1>
              <p className="text-sm text-muted-foreground sm:text-base">
                Your personal shortlist of scholarships, IEEE &amp; PES calls, events, and jobs —
                always private to your account.
              </p>
            </div>
          </div>
        </section>

        {/* Saved Items */}
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          {!user ? (
            <div className="liquid-glass-card mx-auto max-w-lg rounded-3xl p-8 text-center sm:p-10">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Lock className="h-7 w-7" aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-display text-xl font-bold text-foreground">
                Sign in to view your saved opportunities
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Create a free account or sign in to bookmark opportunities and sync your shortlist
                across desktop and mobile.
              </p>
              <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                <Button asChild size="lg" className="liquid-glass-cta rounded-full px-6 text-white dark:text-[#051324]">
                  <Link href="/login?next=/saved">
                    Sign In
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="liquid-glass-panel rounded-full px-6">
                  <Link href="/opportunities">Browse Opportunities</Link>
                </Button>
              </div>
            </div>
          ) : (
            <SavedOpportunitiesList initialItems={items} />
          )}
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
