import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ChevronRight,
  Building2,
  MapPin,
  Calendar,
  Clock,
  ExternalLink,
  Star,
  Tag,
  Globe,
  CheckCircle2,
  ArrowLeft,
  Mail,
} from "lucide-react";
import { getOpportunityBySlug, getRelatedOpportunities } from "@/lib/data";
import { checkContentAccess } from "@/lib/subscription";
import { cn, formatDate, getSafeExternalUrl } from "@/lib/utils";
import { CATEGORY_STYLE_MAP } from "@/types/database";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { OpportunityCard } from "@/components/public/opportunity-card";
import { BookmarkButton } from "@/components/public/bookmark-button";
import { ShareButton, ShareOptionsBar } from "@/components/public/share-button";
import { TrackCategoryView } from "@/components/public/track-category-view";
import {
  DeadlineBadge,
  DeadlineCountdownPanel,
} from "@/components/public/deadline-countdown";
import { ContentLockOverlay } from "@/components/public/content-lock-overlay";
import { NewsletterForm } from "@/components/public/newsletter-form";
import { CategoryIcon } from "@/components/category-icon";
import { MarkdownContent } from "@/components/markdown-content";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

interface OpportunityDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: OpportunityDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const opp = await getOpportunityBySlug(slug);
  if (!opp) return { title: "Opportunity Not Found" };

  const cleanSummary =
    opp.summary.length > 160
      ? `${opp.summary.slice(0, 157).trimEnd()}…`
      : opp.summary;
  const safeImageUrl = getSafeExternalUrl(opp.image_url);
  const ogImages = safeImageUrl
    ? [{ url: safeImageUrl, alt: opp.title }]
    : [
        {
          url: "/og-image.png",
          width: 1200,
          height: 630,
          alt: opp.title,
          type: "image/png",
        },
      ];
  const canonicalPath = `/opportunities/${opp.slug}`;

  return {
    title: opp.title,
    description: cleanSummary,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      title: opp.title,
      description: cleanSummary,
      url: canonicalPath,
      siteName: "IEEE Kerala Hub",
      type: "article",
      locale: "en_IN",
      publishedTime: opp.published_at ?? undefined,
      modifiedTime: opp.updated_at ?? undefined,
      section: opp.categories?.name ?? undefined,
      images: ogImages,
    },
    twitter: {
      card: "summary_large_image",
      title: opp.title,
      description: cleanSummary,
      images: [safeImageUrl ?? "/og-image.png"],
    },
  };
}

export default async function OpportunityDetailPage({
  params,
}: OpportunityDetailPageProps) {
  const { slug } = await params;
  const opp = await getOpportunityBySlug(slug);

  if (!opp) {
    notFound();
  }

  const [related, access] = await Promise.all([
    getRelatedOpportunities(opp.category_id, opp.id, 3),
    checkContentAccess(),
  ]);
  const cat = opp.categories;
  const catStyle =
    (cat?.slug && CATEGORY_STYLE_MAP[cat.slug]) || CATEGORY_STYLE_MAP["ieee-pes-updates"];
  // Never expose external application link when content is locked.
  const safeSourceUrl = access.canViewFull ? getSafeExternalUrl(opp.source_url) : null;

  const infoCards = [
    {
      label: "Organizer",
      value: opp.organizer,
      icon: Building2,
    },
    {
      label: "Location",
      value: opp.location,
      icon: MapPin,
    },
    {
      label: "Event Date",
      value: opp.event_date ? formatDate(opp.event_date, "long") : null,
      icon: Calendar,
    },
    {
      label: "Application Deadline",
      value: opp.deadline ? formatDate(opp.deadline, "long") : null,
      icon: Clock,
    },
  ].filter((c) => Boolean(c.value));

  return (
    <div className="flex min-h-screen flex-col">
      <TrackCategoryView categorySlug={cat?.slug} />
      <SiteHeader />

      <main id="main-content" className="w-full max-w-full flex-1 overflow-x-clip">
        {/* Top Hero Strip */}
        <section className="w-full border-b border-border bg-muted/30">
          <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
            {/* Breadcrumb */}
            <nav
              aria-label="Breadcrumb"
              className="mb-6 flex w-full min-w-0 flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
            >
              <Link href="/" className="hover:text-primary transition-colors">
                Home
              </Link>
              <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {cat ? (
                <>
                  <Link
                    href={`/category/${cat.slug}`}
                    className="hover:text-primary transition-colors max-w-full truncate"
                  >
                    {cat.name}
                  </Link>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </>
              ) : (
                <>
                  <Link href="/opportunities" className="hover:text-primary transition-colors">
                    Opportunities
                  </Link>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </>
              )}
              <span className="min-w-0 max-w-full truncate font-medium text-foreground">
                {opp.title}
              </span>
            </nav>

            {/* Badges */}
            <div className="flex flex-wrap items-center gap-2">
              {cat && (
                <Link
                  href={`/category/${cat.slug}`}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-opacity hover:opacity-85",
                    catStyle.badgeBg,
                    catStyle.badgeText,
                    catStyle.ring
                  )}
                >
                  <CategoryIcon name={cat.icon} className="h-3.5 w-3.5" />
                  {cat.name}
                </Link>
              )}

              {opp.is_featured && (
                <Badge
                  variant="outline"
                  className="border-amber-300/80 bg-amber-50 text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/60 dark:text-amber-300"
                >
                  <Star className="h-3 w-3 fill-amber-500 text-amber-500" aria-hidden="true" />
                  Featured
                </Badge>
              )}

              <DeadlineBadge deadline={opp.deadline} size="md" />

              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/80 bg-emerald-50/70 px-2.5 py-0.5 text-xs font-medium text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                Verified
              </span>
            </div>

            {/* Title */}
            <h1 className="mt-5 font-display text-2xl font-extrabold leading-tight tracking-tight text-foreground break-words [overflow-wrap:anywhere] sm:text-4xl">
              {opp.title}
            </h1>

            {/* Attribution line */}
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
              {opp.source_name && (
                <span className="inline-flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  Source: <strong className="font-medium text-foreground">{opp.source_name}</strong>
                </span>
              )}
              {opp.published_at && (
                <span>Published {formatDate(opp.published_at, "long")}</span>
              )}
            </div>

            {/* Action Buttons */}
            <div className="mt-7 flex flex-wrap items-center gap-3">
              {access.canViewFull && safeSourceUrl ? (
                <Button asChild size="lg" className="shadow-sm">
                  <a href={safeSourceUrl} target="_blank" rel="noopener noreferrer">
                    Visit Official Source
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>
                </Button>
              ) : !access.canViewFull ? (
                <Button asChild size="lg" className="shadow-sm">
                  <Link href={`/subscription?next=${encodeURIComponent(`/opportunities/${opp.slug}`)}`}>
                    Subscribe to view full details
                  </Link>
                </Button>
              ) : null}
              <BookmarkButton
                opportunityId={opp.id}
                opportunityTitle={opp.title}
                variant="button"
              />
              <ShareButton title={opp.title} slug={opp.slug} variant="button" />
              <Button asChild variant="ghost" size="sm" className="text-muted-foreground">
                <Link href={cat ? `/category/${cat.slug}` : "/opportunities"}>
                  <ArrowLeft className="h-4 w-4" />
                  Back to {cat ? catStyle.shortLabel : "All Opportunities"}
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Body Content */}
        <article className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <div className="grid w-full min-w-0 gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Main Column */}
            <div className="w-full min-w-0 space-y-6 sm:space-y-8 lg:col-span-8">
              {/* Prominent Live Deadline Countdown */}
              <DeadlineCountdownPanel deadline={opp.deadline} className="w-full min-w-0" />

              {/* Metadata Cards */}
              {infoCards.length > 0 && (
                <div className="grid w-full min-w-0 gap-3 sm:grid-cols-2">
                  {infoCards.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.label}
                        className="liquid-glass-card glow-border flex w-full min-w-0 items-start gap-3 rounded-2xl p-4 transition-transform duration-200 hover:-translate-y-0.5"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                          <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-muted-foreground">
                            {item.label}
                          </p>
                          <p className="mt-0.5 text-sm font-semibold text-foreground break-words [overflow-wrap:anywhere] whitespace-normal">
                            {item.value}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Summary Callout */}
              <div className="liquid-glass-panel w-full min-w-0 rounded-2xl border-primary/25 p-4 sm:p-5 dark:border-sky-400/25">
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Quick Summary
                </p>
                <p className="mt-2 text-[15px] leading-relaxed text-foreground break-words [overflow-wrap:anywhere] whitespace-normal">
                  {opp.summary}
                </p>
              </div>

              {/* Full Content (Subscription Gated) */}
              {access.canViewFull ? (
                <div className="liquid-glass-panel w-full min-w-0 overflow-hidden rounded-2xl p-4 sm:p-8">
                  <h2 className="font-display text-lg font-bold tracking-tight text-foreground border-b border-border pb-3">
                    Full Details
                  </h2>
                  <div className="mt-4 w-full min-w-0">
                    <MarkdownContent content={opp.full_content || opp.summary} />
                  </div>

                  {/* Tags */}
                  {opp.tags && opp.tags.length > 0 && (
                    <div className="mt-8 border-t border-border pt-5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground mr-1">
                          <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                          Tags:
                        </span>
                        {opp.tags.map((tag) => (
                          <Link
                            key={tag}
                            href={`/opportunities?q=${encodeURIComponent(tag)}`}
                            className="rounded-lg border border-border bg-muted/60 px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
                          >
                            #{tag}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Bottom Source CTA */}
                  {safeSourceUrl && (
                    <div className="mt-8 flex w-full min-w-0 flex-col gap-3 rounded-xl border border-border bg-muted/40 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-foreground">
                          Ready to apply or learn more?
                        </p>
                        <p className="text-xs text-muted-foreground break-words whitespace-normal sm:truncate">
                          Always confirm final dates and eligibility on the official announcement.
                        </p>
                      </div>
                      <Button asChild size="sm" className="w-full shrink-0 sm:w-auto">
                        <a href={safeSourceUrl} target="_blank" rel="noopener noreferrer">
                          Open Official Link
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                <ContentLockOverlay
                  returnPath={`/opportunities/${opp.slug}`}
                  authenticated={access.authenticated}
                  statusLabel={access.statusLabel}
                  reason={access.reason}
                />
              )}

              {/* Direct Share Bar (always visible to all visitors) */}
              <div className="liquid-glass-panel w-full min-w-0 rounded-2xl px-4 py-3.5 sm:px-5">
                <ShareOptionsBar title={opp.title} slug={opp.slug} />
              </div>
            </div>

            {/* Sidebar Mini Newsletter CTA */}
            <aside className="w-full min-w-0 space-y-6 lg:col-span-4">
              <div className="liquid-glass-card w-full min-w-0 rounded-2xl p-4 space-y-4 sm:p-5 lg:sticky lg:top-24">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Mail className="h-4.5 w-4.5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="font-display text-sm font-bold text-foreground">
                      Get Weekly Alerts
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Verified Kerala updates every Monday
                    </p>
                  </div>
                </div>
                <NewsletterForm variant="compact" />
              </div>
            </aside>
          </div>
        </article>

        {/* Related Opportunities */}
        {related.length > 0 && (
          <section className="border-t border-border bg-muted/30 py-14">
            <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
                  Related in {cat?.name ?? "this track"}
                </h2>
                {cat && (
                  <Link
                    href={`/category/${cat.slug}`}
                    className="text-sm font-semibold text-primary hover:underline"
                  >
                    See all
                  </Link>
                )}
              </div>
              <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {related.map((item) => (
                  <OpportunityCard key={item.id} opportunity={item} />
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
