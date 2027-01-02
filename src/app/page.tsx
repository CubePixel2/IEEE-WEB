import Link from "next/link";
import {
  ArrowRight,
  ShieldCheck,
  Mail,
  Bot,
  CheckCircle2,
  Layers,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import {
  getCategories,
  getFeaturedOpportunities,
  getOpportunities,
  getPublicStats,
  getSuccessStories,
} from "@/lib/data";
import { getRecommendedOpportunities } from "@/lib/recommendations";
import { cn, formatDate } from "@/lib/utils";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { AnimatedHero } from "@/components/public/animated-hero";
import { AnimatedCategoryCards } from "@/components/public/animated-category-cards";
import { HomeSearchBar } from "@/components/public/home-search-bar";
import { OpportunityCard } from "@/components/public/opportunity-card";
import { SuccessStoriesSection } from "@/components/public/success-stories-section";
import { NewsletterForm } from "@/components/public/newsletter-form";
import { ScrollProgressBar } from "@/components/motion/motion-primitives";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Automated Discovery",
    description:
      "Automated scouts monitor official IEEE Kerala Section, IEEE PES, scholarship portals, and campus feeds to capture new calls without manual hunting.",
    icon: Bot,
    accent: "bg-sky-100 text-[#00629B] dark:bg-sky-950/80 dark:text-sky-400",
  },
  {
    step: "02",
    title: "Human Verification",
    description:
      "Every extracted item enters our moderation queue—where student editors verify dates, links, deduplicate entries, and polish summaries before publishing.",
    icon: ShieldCheck,
    accent: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-400",
  },
  {
    step: "03",
    title: "Weekly Student Digest",
    description:
      "Verified updates publish instantly to the hub and roll into one concise Monday morning email digest (with WhatsApp alerts coming soon).",
    icon: Mail,
    accent: "bg-violet-100 text-violet-700 dark:bg-violet-950/80 dark:text-violet-400",
  },
];

export default async function HomePage() {
  const [categories, featured, latestResult, stats, recommendations, successStories] =
    await Promise.all([
      getCategories(),
      getFeaturedOpportunities(5),
      getOpportunities({ page: 1, pageSize: 6, sort: "newest" }),
      getPublicStats(),
      getRecommendedOpportunities({ limit: 6 }),
      getSuccessStories({ limit: 6 }),
    ]);

  const featuredGrid = featured.slice(0, 3);
  const latestItems = latestResult.items;

  return (
    <div className="flex min-h-screen flex-col">
      <ScrollProgressBar />
      <SiteHeader />

      <main id="main-content" className="bg-liquid-atmosphere flex-1 -mt-16 overflow-x-clip">
        {/* Animated 3D Hero Section */}
        <AnimatedHero featured={featured} stats={stats} />

        {/* Prominent Global Real-Time Search & Filters */}
        <section className="mx-auto max-w-7xl px-4 pt-8 pb-2 sm:px-6 sm:pt-10 lg:px-8">
          <HomeSearchBar categories={categories} />
        </section>

        {/* Interactive 3D Category Track Cards */}
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <div
            data-aos="fade-right"
            suppressHydrationWarning
            className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                Explore by Track
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {categories.length >= 5 ? "Five" : categories.length} pillars for
                engineering students
              </h2>
            </div>
            <Link
              href="/opportunities"
              className="group inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
            >
              Browse all opportunities
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>

          <AnimatedCategoryCards categories={categories} />
        </section>

        {/* Featured Opportunities */}
        {featuredGrid.length > 0 && (
          <section className="border-y border-border/70 bg-muted/35 py-11 sm:py-16">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div
                data-aos="fade-up"
                suppressHydrationWarning
                className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
              >
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                    Editor&apos;s Picks
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                    Featured Opportunities
                  </h2>
                </div>
                <Button asChild variant="outline" size="sm">
                  <Link href="/opportunities?sort=popular">
                    See popular picks
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>

              <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {featuredGrid.map((opp, idx) => (
                  <div
                    key={opp.id}
                    data-aos="fade-up"
                    data-aos-delay={idx * 90}
                    suppressHydrationWarning
                    className="h-full"
                  >
                    <OpportunityCard opportunity={opp} />
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Recommended for You (logged-in) / Trending Opportunities (guests) */}
        {recommendations.items.length > 0 && (
          <section className="mx-auto max-w-7xl px-4 py-11 sm:px-6 sm:py-16 lg:px-8">
            <div
              data-aos="fade-up"
              suppressHydrationWarning
              className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
            >
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
                  {recommendations.isPersonalized ? (
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {recommendations.eyebrow}
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  {recommendations.heading}
                </h2>
                <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
                  {recommendations.description}
                </p>
              </div>
              <Button asChild variant="outline" size="sm" className="w-fit">
                <Link href={recommendations.viewAllHref}>
                  {recommendations.viewAllLabel}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>

            <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {recommendations.items.map((opp, idx) => (
                <div
                  key={opp.id}
                  data-aos="fade-up"
                  data-aos-delay={(idx % 3) * 80}
                  suppressHydrationWarning
                  className="h-full"
                >
                  <OpportunityCard opportunity={opp} />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* How It Works */}
        <section className="mx-auto max-w-7xl px-4 py-11 sm:px-6 sm:py-16 lg:px-8">
          <div data-aos="fade-up" suppressHydrationWarning className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Trust &amp; Curation Pipeline
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              How opportunities reach your feed
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Automation handles the discovery noise. Human editors verify accuracy so every link,
              summary, and deadline you see can be trusted.
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:mt-10 sm:gap-6 md:grid-cols-3">
            {WORKFLOW_STEPS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  data-aos="flip-up"
                  data-aos-delay={idx * 110}
                  suppressHydrationWarning
                  className="h-full"
                >
                  <div className="liquid-glass-card glow-border group relative h-full rounded-2xl p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl sm:p-6">
                    <div className="flex items-center justify-between">
                      <div
                        className={cn(
                          "flex h-11 w-11 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110",
                          item.accent
                        )}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <span className="font-display text-3xl font-extrabold text-muted-foreground/20">
                        {item.step}
                      </span>
                    </div>
                    <h3 className="mt-4 font-display text-lg font-bold tracking-tight text-foreground">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Latest Opportunities */}
        <section className="border-t border-border/70 bg-muted/25 py-11 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div
              data-aos="fade-up"
              suppressHydrationWarning
              className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Recently Verified
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  Latest Opportunities
                </h2>
              </div>
              <Button asChild variant="outline">
                <Link href="/opportunities">
                  View all {stats.publishedCount > 0 ? `${stats.publishedCount} ` : ""}opportunities
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>

            {latestItems.length > 0 ? (
              <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {latestItems.map((opp, idx) => (
                  <div
                    key={opp.id}
                    data-aos="fade-up"
                    data-aos-delay={(idx % 3) * 80}
                    suppressHydrationWarning
                    className="h-full"
                  >
                    <OpportunityCard opportunity={opp} />
                  </div>
                ))}
              </div>
            ) : (
              <div data-aos="zoom-in" suppressHydrationWarning className="mt-8">
                <div className="liquid-glass-card rounded-2xl border border-dashed border-border p-12 text-center">
                  <Layers
                    className="mx-auto h-10 w-10 text-muted-foreground/50"
                    aria-hidden="true"
                  />
                  <h3 className="mt-3 font-display text-lg font-semibold text-foreground">
                    No opportunities published yet
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Check back shortly or subscribe below to receive our next verified digest.
                  </p>
                  <Button asChild className="mt-5" size="sm">
                    <Link href="#newsletter">Subscribe for updates</Link>
                  </Button>
                </div>
              </div>
            )}

            {latestItems.length > 0 && latestItems[0].published_at && (
              <p className="mt-6 text-right text-xs text-muted-foreground">
                Last verified update: {formatDate(latestItems[0].published_at, "long")}
              </p>
            )}
          </div>
        </section>

        {/* Success Stories / Testimonials — prominent social-proof band before newsletter */}
        {successStories.length > 0 && (
          <div className="border-t border-border/70 bg-gradient-to-b from-[#00629B]/[0.05] via-emerald-500/[0.03] to-transparent dark:from-sky-500/[0.09] dark:via-emerald-500/[0.04]">
            <SuccessStoriesSection stories={successStories} />
          </div>
        )}

        {/* Newsletter Subscription Band */}
        <section id="newsletter" className="scroll-mt-20 border-t border-border py-12 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div
              data-aos="zoom-in"
              suppressHydrationWarning
              className="liquid-glass-card glow-border relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#00629B]/[0.08] via-card/60 to-teal-500/[0.08] p-5 shadow-lg sm:p-10 lg:p-12 dark:from-sky-500/[0.12] dark:via-card/55 dark:to-teal-500/[0.08]"
            >
              <div className="grid items-center gap-7 sm:gap-10 lg:grid-cols-12">
                <div
                  data-aos="fade-right"
                  data-aos-delay={80}
                  suppressHydrationWarning
                  className="space-y-4 lg:col-span-6"
                >
                  <Badge variant="outline" className="border-primary/30 bg-card/80 text-primary">
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    Every Monday · Free for Students
                  </Badge>
                  <h2 className="font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                    Start your week ahead of every deadline.
                  </h2>
                  <p className="text-base leading-relaxed text-muted-foreground">
                    Join students from IEEE Student Branches across Kerala receiving one clean,
                    human-verified email every Monday—covering scholarships, PES calls, emerging
                    tech briefs, and upcoming campus fests.
                  </p>
                  <ul className="space-y-2 pt-1 text-sm text-foreground/90">
                    {[
                      "Closing-soon scholarship & grant reminders",
                      "Curated IEEE Kerala Section & PES Chapter announcements",
                      "Early opt-in for upcoming instant WhatsApp alerts",
                    ].map((point) => (
                      <li key={point} className="flex items-center gap-2.5">
                        <CheckCircle2
                          className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                          aria-hidden="true"
                        />
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>

                <div
                  data-aos="fade-left"
                  data-aos-delay={140}
                  suppressHydrationWarning
                  className="lg:col-span-6"
                >
                  <div className="liquid-glass-card rounded-2xl p-4 shadow-md sm:p-6">
                    <NewsletterForm />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
