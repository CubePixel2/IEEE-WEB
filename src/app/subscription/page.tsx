import type { Metadata } from "next";
import Link from "next/link";
import {
  Sparkles,
  ArrowLeft,
} from "lucide-react";
import { checkContentAccess } from "@/lib/subscription";
import { formatDate } from "@/lib/utils";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { SubscriptionPlans } from "@/components/subscription/subscription-plans";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Subscription Plans",
  description:
    "Subscribe to IEEE Kerala Hub to unlock full opportunity details, eligibility, and official application links.",
};

interface SubscriptionPageProps {
  searchParams: Promise<{ next?: string }>;
}

export default async function SubscriptionPage({ searchParams }: SubscriptionPageProps) {
  const { next } = await searchParams;
  const access = await checkContentAccess();

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main id="main-content" className="flex-1 bg-muted/20">
        {/* Hero */}
        <section className="border-b border-border bg-ieee-grid">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 text-center">
            <Badge variant="outline" className="border-primary/30 bg-card/90 text-primary">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              IEEE Kerala Hub Membership
            </Badge>
            <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
              Unlock every verified opportunity
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Everyone can preview titles, short summaries, categories, and dates. Subscribe to
              unlock full descriptions, eligibility checklists, and official application links
              instantly.
            </p>

            {/* Current Account Status Pill */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              {access.authenticated ? (
                <Badge
                  variant={
                    access.canViewFull
                      ? access.isFreeRole
                        ? "success"
                        : "default"
                      : "warning"
                  }
                  className="px-3 py-1 text-xs"
                >
                  Status: {access.statusLabel}
                  {access.subscriptionExpiresAt && access.subscriptionStatus === "active"
                    ? ` · until ${formatDate(access.subscriptionExpiresAt)}`
                    : ""}
                </Badge>
              ) : (
                <Button asChild variant="outline" size="sm" className="bg-card/90">
                  <Link href="/login?next=/subscription">
                    Already subscribed? Sign in
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </section>

        {/* Pricing Plans */}
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
          <SubscriptionPlans
            authenticated={access.authenticated}
            hasActiveAccess={access.canViewFull}
            isFreeAccess={access.isFreeRole}
            isMeaExempt={access.isMeaExempt}
            nextPath={next}
          />

          <div className="flex justify-center pt-2">
            <Button asChild variant="ghost" size="sm">
              <Link href={next && next.startsWith("/") && !next.startsWith("//") ? next : "/opportunities"}>
                <ArrowLeft className="h-4 w-4" />
                Back to Opportunities
              </Link>
            </Button>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
