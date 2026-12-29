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
import { cn, formatDate, daysUntil, getSafeExternalUrl } from "@/lib/utils";
import { CATEGORY_STYLE_MAP } from "@/types/database";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { OpportunityCard } from "@/components/public/opportunity-card";
import { CopyLinkButton } from "@/components/public/copy-link-button";
import { BookmarkButton } from "@/components/public/bookmark-button";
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

  return {
    title: opp.title,
    description: opp.summary,
    openGraph: {
      title: opp.title,
      description: opp.summary,
      type: "article",
      publishedTime: opp.published_at ?? undefined,
    },
  };
}

function getDeadlineMeta(deadline: string | null) {
  if (!deadline) return null;
  const d = daysUntil(deadline);
  if (d === null) return null;
  if (d < 0) {
    return {
      label: "Deadline passed",
      className: "border-border bg-muted text-muted-foreground",
    };
  }
  if (d === 0) {
    return {
      label: "Closes today",
      className:
        "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-300",
    };
  }
  if (d <= 7) {
    return {
      label: d === 1 ? "Closing tomorrow" : `Closing soon · ${d} days left`,
      className:
        "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300",
    };
  }
  return {
    label: `${d} days remaining`,
    className:
      "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300",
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
  const deadlineMeta = getDeadlineMeta(opp.deadline);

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
      <SiteHeader />

      <main id="main-content" className="flex-1">
        {/* Top Hero Strip */}
        <section className="border-b border-border bg-muted/30">
          <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
            {/* Breadcrumb */}
            <nav
              aria-label="Breadcrumb"
              className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
            >
              <Link href="/" className="hover:text-primary transition-colors">
                Home
              </Link>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              {cat ? (
                <>
                  <Link
                    href={`/category/${cat.slug}`}
                    className="hover:text-primary transition-colors"
                  >
                    {cat.name}
                  </Link>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </>
              ) : (
                <>
                  <Link href="/opportunities" className="hover:text-primary transition-colors">
                    Opportunities
                  </Link>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </>
              )}
              <span className="truncate max-w-[20rem] font-medium text-foreground">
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

              {deadlineMeta && (
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                    deadlineMeta.className
                  )}
                >
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  {deadlineMeta.label}
                </span>
              )}

              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/80 bg-emerald-50/70 px-2.5 py-0.5 text-xs font-medium text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                Verified
              </span>
            </div>

            {/* Title */}
            <h1 className="mt-5 font-display text-3xl font-extrabold leading-tight tracking-tight text-foreground sm:text-4xl">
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
              <CopyLinkButton title={opp.title} />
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
        <article className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12">
            {/* Main Column */}
            <div className="lg:col-span-8 space-y-8">
              {/* Metadata Cards */}
              {infoCards.length > 0 && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {infoCards.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.label}
                        className="liquid-glass-card glow-border flex items-start gap-3 rounded-2xl p-4 transition-transform duration-200 hover:-translate-y-0.5"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                          <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-muted-foreground">
                            {item.label}
                          </p>
                          <p className="mt-0.5 text-sm font-semibold text-foreground break-words">
                            {item.value}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Summary Callout */}
              <div className="liquid-glass-panel rounded-2xl border-primary/25 p-5 dark:border-sky-400/25">
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Quick Summary
                </p>
                <p className="mt-2 text-[15px] leading-relaxed text-foreground">
                  {opp.summary}
                </p>
              </div>

              {/* Full Content (Subscription Gated) */}
              {access.canViewFull ? (
                <div className="liquid-glass-panel rounded-2xl p-6 sm:p-8">
                  <h2 className="font-display text-lg font-bold tracking-tight text-foreground border-b border-border pb-3">
                    Full Details
                  </h2>
                  <div className="mt-4">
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
                    <div className="mt-8 flex flex-col gap-3 rounded-xl border border-border bg-muted/40 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground">
                          Ready to apply or learn more?
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          Always confirm final dates and eligibility on the official announcement.
                        </p>
                      </div>
                      <Button asChild size="sm" className="shrink-0">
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
            </div>

            {/* Sidebar Mini Newsletter CTA */}
            <aside className="lg:col-span-4 space-y-6">
              <div className="liquid-glass-card sticky top-24 rounded-2xl p-5 space-y-4">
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
