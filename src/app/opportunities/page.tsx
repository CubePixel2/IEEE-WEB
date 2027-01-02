import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { SearchX, Compass } from "lucide-react";
import { getCategories, getOpportunities } from "@/lib/data";
import { parseDeadlineFilter, parseSortOption } from "@/lib/search-filters";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { FilterBar } from "@/components/public/filter-bar";
import { OpportunityCard } from "@/components/public/opportunity-card";
import { Pagination } from "@/components/public/pagination";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/input";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "All Opportunities",
  description:
    "Browse and filter all human-verified IEEE, IEEE PES, emerging tech, scholarship, and event opportunities for Kerala engineering students.",
  alternates: { canonical: "/opportunities" },
  openGraph: {
    title: "All Opportunities | IEEE Kerala Hub",
    description:
      "Browse and filter verified IEEE & PES updates, scholarships, emerging tech briefs, internships, and events across Kerala.",
    url: "/opportunities",
    siteName: "IEEE Kerala Hub",
    type: "website",
    locale: "en_IN",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "All Opportunities – IEEE Kerala Hub", type: "image/png" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "All Opportunities | IEEE Kerala Hub",
    description:
      "Browse and filter verified IEEE & PES updates, scholarships, emerging tech briefs, internships, and events across Kerala.",
    images: ["/og-image.png"],
  },
};

interface OpportunitiesPageProps {
  searchParams: Promise<{
    q?: string;
    sort?: string;
    deadline?: string;
    upcoming?: string;
    category?: string;
    page?: string;
  }>;
}

export default async function OpportunitiesPage({ searchParams }: OpportunitiesPageProps) {
  const params = await searchParams;
  const search = params.q?.trim() || undefined;
  const sort = parseSortOption(params.sort);
  const deadline = parseDeadlineFilter(params.deadline, params.upcoming);
  const categorySlug = params.category?.trim() || undefined;
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);

  const [categories, result] = await Promise.all([
    getCategories(),
    getOpportunities({
      categorySlug,
      search,
      sort,
      deadline,
      page,
      pageSize: 9,
    }),
  ]);

  const hasFilters = Boolean(search || deadline !== "all" || categorySlug || sort !== "newest");

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main id="main-content" className="flex-1">
        {/* Page Header */}
        <section className="border-b border-border bg-ieee-grid relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-background/50 to-background"
          />
          <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-3 max-w-3xl">
              <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-primary/25 bg-card/85 px-3 py-1 text-xs font-semibold text-primary">
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                Verified Directory
              </div>
              <h1 className="font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                All Opportunities
              </h1>
              <p className="text-base text-muted-foreground">
                Search across IEEE &amp; PES calls, emerging technology updates, scholarships, and
                technical events curated for students across Kerala.
              </p>
            </div>
          </div>
        </section>

        {/* Main Directory */}
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <Suspense
            fallback={<Skeleton className="h-28 w-full rounded-2xl" />}
          >
            <FilterBar
              categories={categories}
              activeCategorySlug={categorySlug}
              showCategoryPills
              totalCount={result.total}
            />
          </Suspense>

          {/* Results meta */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
            <p>
              Showing{" "}
              <span className="font-semibold text-foreground">{result.items.length}</span> of{" "}
              <span className="font-semibold text-foreground">{result.total}</span>{" "}
              {result.total === 1 ? "opportunity" : "opportunities"}
              {search ? (
                <>
                  {" "}
                  for <span className="font-medium text-foreground">&ldquo;{search}&rdquo;</span>
                </>
              ) : null}
              {result.category ? (
                <>
                  {" "}
                  in <span className="font-medium text-foreground">{result.category.name}</span>
                </>
              ) : null}
            </p>
            {result.totalPages > 1 && (
              <p className="text-xs">
                Page {result.page} of {result.totalPages}
              </p>
            )}
          </div>

          {/* Grid or Empty state */}
          {result.items.length > 0 ? (
            <>
              <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {result.items.map((opp) => (
                  <OpportunityCard key={opp.id} opportunity={opp} />
                ))}
              </div>

              <Pagination
                currentPage={result.page}
                totalPages={result.totalPages}
                basePath="/opportunities"
                searchParams={{
                  q: search,
                  sort: sort !== "newest" ? sort : undefined,
                  deadline: deadline !== "all" ? deadline : undefined,
                  category: categorySlug,
                }}
              />
            </>
          ) : (
            <div className="mt-10">
              <EmptyState
                icon={SearchX}
                title="No matching opportunities found"
                description={
                  hasFilters
                    ? "Try broadening your search terms, adjusting the deadline filter, or clearing your active filters."
                    : "There are no published opportunities available right now. Check back soon for fresh verified updates."
                }
                actions={
                  hasFilters ? (
                    <Button asChild variant="outline" className="liquid-glass-panel">
                      <Link href="/opportunities">Clear all filters</Link>
                    </Button>
                  ) : (
                    <Button asChild>
                      <Link href="/newsletter">Get weekly updates</Link>
                    </Button>
                  )
                }
              />
            </div>
          )}
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
