import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, SearchX, ArrowLeft } from "lucide-react";
import { getCategories, getOpportunities } from "@/lib/data";
import { parseDeadlineFilter, parseSortOption } from "@/lib/search-filters";
import { cn } from "@/lib/utils";
import { CATEGORY_STYLE_MAP } from "@/types/database";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { FilterBar } from "@/components/public/filter-bar";
import { OpportunityCard } from "@/components/public/opportunity-card";
import { Pagination } from "@/components/public/pagination";
import { CategoryIcon } from "@/components/category-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/input";

export const dynamic = "force-dynamic";

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    q?: string;
    sort?: string;
    deadline?: string;
    upcoming?: string;
    page?: string;
  }>;
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const categories = await getCategories();
  const cat = categories.find((c) => c.slug === slug);
  if (!cat) return { title: "Category Not Found" };
  const canonicalPath = `/category/${cat.slug}`;
  return {
    title: cat.name,
    description: cat.description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      title: `${cat.name} | IEEE Kerala Hub`,
      description: cat.description,
      url: canonicalPath,
      siteName: "IEEE Kerala Hub",
      type: "website",
      locale: "en_IN",
      images: [
        {
          url: "/og-image.png",
          width: 1200,
          height: 630,
          alt: `${cat.name} – IEEE Kerala Hub`,
          type: "image/png",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${cat.name} | IEEE Kerala Hub`,
      description: cat.description,
      images: ["/og-image.png"],
    },
  };
}

export default async function CategoryPage({ params, searchParams }: CategoryPageProps) {
  const { slug } = await params;
  const sp = await searchParams;

  const search = sp.q?.trim() || undefined;
  const sort = parseSortOption(sp.sort);
  const deadline = parseDeadlineFilter(sp.deadline, sp.upcoming);
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);

  const [categories, result] = await Promise.all([
    getCategories(),
    getOpportunities({
      categorySlug: slug,
      search,
      sort,
      deadline,
      page,
      pageSize: 9,
    }),
  ]);

  if (!result.category) {
    notFound();
  }

  const category = result.category;
  const catWithCount = categories.find((c) => c.id === category.id);
  const style =
    CATEGORY_STYLE_MAP[category.slug] ?? CATEGORY_STYLE_MAP["ieee-pes-updates"];
  const hasFilters = Boolean(search || deadline !== "all" || sort !== "newest");

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main id="main-content" className="flex-1">
        {/* Category Hero Banner */}
        <section className="relative overflow-hidden border-b border-border bg-ieee-grid">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-background/45 via-background/70 to-background"
          />
          <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
            {/* Breadcrumb */}
            <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Link href="/" className="hover:text-primary transition-colors">
                Home
              </Link>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              <Link href="/opportunities" className="hover:text-primary transition-colors">
                Opportunities
              </Link>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="font-medium text-foreground">{category.name}</span>
            </nav>

            <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <div className="flex items-start gap-4 max-w-3xl">
                <div
                  className={cn(
                    "flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border shadow-xs",
                    style.badgeBg,
                    style.accent,
                    style.ring
                  )}
                >
                  <CategoryIcon name={category.icon} className="h-7 w-7" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                      {category.name}
                    </h1>
                    <Badge
                      variant="outline"
                      className={cn(
                        "font-semibold",
                        style.badgeBg,
                        style.badgeText,
                        style.ring
                      )}
                    >
                      {catWithCount?.count ?? result.total} published
                    </Badge>
                  </div>
                  <p className="mt-2.5 text-base leading-relaxed text-muted-foreground">
                    {category.description}
                  </p>
                </div>
              </div>

              <Button asChild variant="outline" size="sm" className="w-fit shrink-0 bg-card/85">
                <Link href="/opportunities">
                  <ArrowLeft className="h-3.5 w-3.5" />
                  All tracks
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Filtered Grid */}
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <Suspense fallback={<Skeleton className="h-18 w-full rounded-2xl" />}>
            <FilterBar
              categories={categories}
              activeCategorySlug={category.slug}
              showCategoryPills
              totalCount={result.total}
            />
          </Suspense>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
            <p>
              Showing{" "}
              <span className="font-semibold text-foreground">{result.items.length}</span> of{" "}
              <span className="font-semibold text-foreground">{result.total}</span>{" "}
              {result.total === 1 ? "item" : "items"}
              {search ? (
                <>
                  {" "}
                  matching <span className="font-medium text-foreground">&ldquo;{search}&rdquo;</span>
                </>
              ) : null}
            </p>
            {result.totalPages > 1 && (
              <p className="text-xs">
                Page {result.page} of {result.totalPages}
              </p>
            )}
          </div>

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
                basePath={`/category/${category.slug}`}
                searchParams={{
                  q: search,
                  sort: sort !== "newest" ? sort : undefined,
                  deadline: deadline !== "all" ? deadline : undefined,
                }}
              />
            </>
          ) : (
            <div className="mt-10">
              <EmptyState
                icon={SearchX}
                iconClassName={cn(style.badgeBg, style.accent)}
                title={
                  hasFilters
                    ? `No items in ${category.name} match`
                    : `No ${category.name} posted yet`
                }
                description={
                  hasFilters
                    ? "Adjust your search terms or deadline filter to see more verified listings in this track."
                    : "New verified items for this track will appear here as soon as our editors approve them."
                }
                actions={
                  <>
                    {hasFilters && (
                      <Button asChild variant="outline" className="liquid-glass-panel">
                        <Link href={`/category/${category.slug}`}>Clear filters</Link>
                      </Button>
                    )}
                    <Button asChild>
                      <Link href="/opportunities">Browse all opportunities</Link>
                    </Button>
                  </>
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
