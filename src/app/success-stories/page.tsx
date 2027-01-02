import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Mail, Sparkles } from "lucide-react";
import { getSuccessStories } from "@/lib/data";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { SuccessStoriesSection } from "@/components/public/success-stories-section";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Success Stories",
  description:
    "Hear from engineering students across Kerala who discovered scholarships, internships, grants, and events through the IEEE Opportunity & Information Hub.",
  alternates: { canonical: "/success-stories" },
  openGraph: {
    title: "Success Stories | IEEE Kerala Hub",
    description:
      "Scholarships won, internships landed, hackathons conquered, and IEEE PES grants earned by students across Kerala.",
    url: "/success-stories",
    siteName: "IEEE Kerala Hub",
    type: "website",
    locale: "en_IN",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "Success Stories – IEEE Kerala Hub", type: "image/png" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Success Stories | IEEE Kerala Hub",
    description:
      "Scholarships won, internships landed, hackathons conquered, and IEEE PES grants earned by students across Kerala.",
    images: ["/og-image.png"],
  },
};

export default async function SuccessStoriesPage() {
  const stories = await getSuccessStories({ limit: 50 });

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main
        id="main-content"
        className="bg-liquid-atmosphere flex-1 pt-24 pb-20 sm:pt-28"
      >
        {/* Hero */}
        <section className="mx-auto max-w-7xl px-4 pb-4 sm:px-6 lg:px-8">
          <div
            data-aos="fade-up"
            suppressHydrationWarning
            className="liquid-glass-card relative overflow-hidden rounded-3xl px-6 py-10 text-center sm:px-10 sm:py-14"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#00629B] via-sky-400 to-emerald-400"
            />
            <div className="mx-auto inline-flex items-center gap-2 rounded-full liquid-glass px-3.5 py-1 text-xs font-semibold text-primary">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Kerala Student Community
            </div>
            <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
              Success Stories
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Scholarships won, internships landed, hackathons conquered, and IEEE PES grants earned by students staying ahead with verified updates.
            </p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <Button
                asChild
                className="bg-[#00629B] text-white hover:bg-[#004f7c] dark:bg-sky-500 dark:text-[#051324] dark:hover:bg-sky-400"
              >
                <Link href="/opportunities">
                  Browse Opportunities
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" className="liquid-glass-panel">
                <Link href="/newsletter">
                  <Mail className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  Join Weekly Digest
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Full Stories Grid */}
        {stories.length > 0 ? (
          <SuccessStoriesSection stories={stories} showHeader={false} showViewAll={false} />
        ) : (
          <section className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 lg:px-8">
            <div className="liquid-glass-card rounded-3xl border border-dashed border-border p-12">
              <h2 className="font-display text-xl font-bold text-foreground">
                Student stories coming soon
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Check back soon to see highlights from engineering students across Kerala.
              </p>
            </div>
          </section>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
