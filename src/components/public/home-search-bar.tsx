"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  Clock,
  Loader2,
  MapPin,
  Search,
  SearchX,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getDeadlineCountdown } from "@/lib/deadline";
import {
  DEADLINE_OPTIONS,
  getDeadlineLabel,
  getSortLabel,
  SORT_OPTIONS,
  type DeadlineFilter,
  type SortOption,
} from "@/lib/search-filters";
import { CATEGORY_STYLE_MAP, type Category, type Opportunity } from "@/types/database";
import { CategoryIcon } from "@/components/category-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SearchResultsSkeleton } from "@/components/ui/skeletons";

interface HomeSearchBarProps {
  categories: (Category & { count?: number })[];
}

export function HomeSearchBar({ categories }: HomeSearchBarProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);

  const [query, setQuery] = React.useState("");
  const [categorySlug, setCategorySlug] = React.useState("");
  const [deadline, setDeadline] = React.useState<DeadlineFilter>("all");
  const [sort, setSort] = React.useState<SortOption>("newest");

  const [results, setResults] = React.useState<Opportunity[]>([]);
  const [total, setTotal] = React.useState<number>(0);
  const [loading, setLoading] = React.useState(false);
  const [panelOpen, setPanelOpen] = React.useState(false);
  const [hasFetched, setHasFetched] = React.useState(false);

  const hasActiveFilters = Boolean(
    query.trim() || categorySlug || deadline !== "all" || sort !== "newest"
  );

  const buildDirectoryHref = React.useCallback(() => {
    const sp = new URLSearchParams();
    if (query.trim()) sp.set("q", query.trim());
    if (categorySlug) sp.set("category", categorySlug);
    if (deadline !== "all") sp.set("deadline", deadline);
    if (sort !== "newest") sp.set("sort", sort);
    const qs = sp.toString();
    return `/opportunities${qs ? `?${qs}` : ""}`;
  }, [query, categorySlug, deadline, sort]);

  // Press "/" anywhere outside an input to focus global search; Esc closes results
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPanelOpen(false);
        return;
      }
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA" &&
        document.activeElement?.tagName !== "SELECT"
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Close dropdown when clicking outside
  React.useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setPanelOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  // Fast debounced real-time search against /api/opportunities
  React.useEffect(() => {
    if (!hasActiveFilters) {
      setResults([]);
      setTotal(0);
      setHasFetched(false);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setPanelOpen(true);
      try {
        const sp = new URLSearchParams({
          page: "1",
          pageSize: "6",
        });
        if (query.trim()) sp.set("search", query.trim());
        if (categorySlug) sp.set("category", categorySlug);
        if (deadline !== "all") sp.set("deadline", deadline);
        if (sort !== "newest") sp.set("sort", sort);

        const res = await fetch(`/api/opportunities?${sp.toString()}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!res.ok) return;
        const json = await res.json().catch(() => ({}));
        setResults((json.items ?? []) as Opportunity[]);
        setTotal(typeof json.total === "number" ? json.total : 0);
        setHasFetched(true);
      } catch (err) {
        if ((err as { name?: string })?.name !== "AbortError") {
          setResults([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 220);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, categorySlug, deadline, sort, hasActiveFilters]);

  const clearAll = () => {
    setQuery("");
    setCategorySlug("");
    setDeadline("all");
    setSort("newest");
    setPanelOpen(false);
    inputRef.current?.focus();
  };

  const activeCategoryName = categories.find((c) => c.slug === categorySlug)?.name;

  return (
    <div ref={containerRef} className="relative z-20 mx-auto max-w-5xl">
      <div className="liquid-glass-panel glow-border rounded-3xl p-3.5 shadow-xl sm:p-5">
        {/* Search Input Row */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            window.location.href = buildDirectoryHref();
          }}
          className="relative flex items-center"
          role="search"
          aria-label="Global opportunity search"
        >
          <Search
            className="pointer-events-none absolute left-4 h-4.5 w-4.5 text-primary"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onFocus={() => {
              if (hasActiveFilters) setPanelOpen(true);
            }}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search IEEE updates, scholarships, events, colleges, skills…"
            aria-label="Search across all opportunities"
            className="h-12 w-full rounded-2xl border border-white/75 bg-white/70 pl-11 pr-24 text-[14px] font-medium text-foreground placeholder:text-muted-foreground shadow-[inset_0_1px_2px_rgba(0,0,0,0.04)] backdrop-blur-md transition-all focus:border-primary/50 focus:bg-white/95 focus:outline-none focus:ring-2 focus:ring-ring/40 sm:pr-28 sm:text-[15px] dark:border-sky-300/20 dark:bg-[#0b1a30]/75 dark:focus:border-sky-400/50 dark:focus:bg-[#0f2340]/90"
          />
          <div className="absolute right-1.5 flex items-center gap-1 sm:right-2 sm:gap-1.5">
            {loading && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search text"
                className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            <kbd className="hidden rounded-lg border border-border/80 bg-muted/70 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground sm:inline-block">
              /
            </kbd>
            <Button
              type="submit"
              size="sm"
              className="liquid-glass-cta h-9 rounded-xl px-3 text-xs font-semibold text-white sm:h-8 dark:text-[#051324]"
            >
              Search
            </Button>
          </div>
        </form>

        {/* Compact Filter Row — Category full-width + Deadline/Sort paired on mobile */}
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-2.5">
          {/* Category */}
          <div className="relative col-span-2 sm:col-span-1">
            <select
              aria-label="Filter by category"
              value={categorySlug}
              onChange={(e) => setCategorySlug(e.target.value)}
              className="h-11 w-full appearance-none rounded-xl border border-white/70 bg-white/60 pl-3 pr-8 text-[13px] font-semibold text-foreground backdrop-blur-md transition-colors hover:bg-white/85 focus:outline-none focus:ring-2 focus:ring-ring/50 cursor-pointer sm:h-10 sm:text-xs dark:border-sky-300/18 dark:bg-[#0b1a30]/65 dark:hover:bg-[#112645]/80"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>
            <SlidersHorizontal
              className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
          </div>

          {/* Deadline */}
          <div className="relative">
            <select
              aria-label="Filter by deadline"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value as DeadlineFilter)}
              className="h-11 w-full appearance-none rounded-xl border border-white/70 bg-white/60 pl-3 pr-8 text-[13px] font-semibold text-foreground backdrop-blur-md transition-colors hover:bg-white/85 focus:outline-none focus:ring-2 focus:ring-ring/50 cursor-pointer sm:h-10 sm:text-xs dark:border-sky-300/18 dark:bg-[#0b1a30]/65 dark:hover:bg-[#112645]/80"
            >
              {DEADLINE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <CalendarClock
              className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
          </div>

          {/* Sort */}
          <div className="relative">
            <select
              aria-label="Sort opportunities"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortOption)}
              className="h-11 w-full appearance-none rounded-xl border border-white/70 bg-white/60 pl-3 pr-8 text-[13px] font-semibold text-foreground backdrop-blur-md transition-colors hover:bg-white/85 focus:outline-none focus:ring-2 focus:ring-ring/50 cursor-pointer sm:h-10 sm:text-xs dark:border-sky-300/18 dark:bg-[#0b1a30]/65 dark:hover:bg-[#112645]/80"
            >
              {SORT_OPTIONS.filter((o) => o.value !== "popular").map((opt) => (
                <option key={opt.value} value={opt.value}>
                  Sort: {opt.label}
                </option>
              ))}
            </select>
            <Clock
              className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Active Filter Chips + Count */}
        {hasActiveFilters && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border/60 pt-3">
            {hasFetched && (
              <Badge variant="secondary" className="text-[11px] font-semibold tabular-nums">
                {total} {total === 1 ? "opportunity" : "opportunities"} found
              </Badge>
            )}
            {query.trim() && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary cursor-pointer"
              >
                “{query.trim()}”
                <X className="h-3 w-3" />
              </button>
            )}
            {activeCategoryName && (
              <button
                type="button"
                onClick={() => setCategorySlug("")}
                className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary cursor-pointer"
              >
                {activeCategoryName}
                <X className="h-3 w-3" />
              </button>
            )}
            {deadline !== "all" && (
              <button
                type="button"
                onClick={() => setDeadline("all")}
                className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary cursor-pointer"
              >
                {getDeadlineLabel(deadline)}
                <X className="h-3 w-3" />
              </button>
            )}
            {sort !== "newest" && (
              <button
                type="button"
                onClick={() => setSort("newest")}
                className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary cursor-pointer"
              >
                {getSortLabel(sort)}
                <X className="h-3 w-3" />
              </button>
            )}
            <button
              type="button"
              onClick={clearAll}
              className="ml-auto text-[11px] font-semibold text-muted-foreground hover:text-destructive transition-colors cursor-pointer"
            >
              Clear all filters
            </button>
          </div>
        )}
      </div>

      {/* Real-Time Results Drawer */}
      <AnimatePresence>
        {panelOpen && hasActiveFilters && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.99 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="liquid-glass-modal mt-2.5 overflow-hidden rounded-3xl p-4 shadow-2xl sm:p-5"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-foreground">
                {loading
                  ? "Searching opportunities…"
                  : `${total} ${total === 1 ? "opportunity" : "opportunities"} found`}
              </p>
              <Link
                href={buildDirectoryHref()}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                View all results
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {loading ? (
              <SearchResultsSkeleton count={4} />
            ) : results.length > 0 ? (
              <div className="grid gap-2.5 sm:grid-cols-2">
                {results.map((item) => {
                  const style =
                    (item.categories?.slug && CATEGORY_STYLE_MAP[item.categories.slug]) ||
                    CATEGORY_STYLE_MAP["ieee-pes-updates"];
                  const deadline = getDeadlineCountdown(item.deadline);
                  return (
                    <Link
                      key={item.id}
                      href={`/opportunities/${item.slug}`}
                      onClick={() => setPanelOpen(false)}
                      className="group flex flex-col justify-between gap-2 rounded-2xl border border-border/70 bg-background/70 p-3.5 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:bg-card hover:shadow-md"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-medium",
                            style.badgeBg,
                            style.badgeText,
                            style.ring
                          )}
                        >
                          <CategoryIcon name={item.categories?.icon} className="h-3 w-3" />
                          {style.shortLabel}
                        </span>
                        {deadline.status !== "none" && (
                          <span
                            className={cn(
                              "text-[10.5px] font-semibold tabular-nums whitespace-nowrap",
                              deadline.status === "expired"
                                ? "text-muted-foreground"
                                : deadline.isUrgent
                                ? "text-red-600 dark:text-red-300"
                                : deadline.status === "ending-soon"
                                ? "text-amber-700 dark:text-amber-300"
                                : "text-emerald-700 dark:text-emerald-300"
                            )}
                          >
                            {deadline.label}
                          </span>
                        )}
                      </div>
                      <div>
                        <p className="font-display text-sm font-semibold text-foreground line-clamp-1 group-hover:text-primary">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">
                          {item.summary}
                        </p>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1 truncate">
                          <MapPin className="h-3 w-3 shrink-0" />
                          {item.location || item.organizer || "Kerala"}
                        </span>
                        <span className="inline-flex items-center gap-0.5 font-semibold text-primary shrink-0">
                          Open
                          <ArrowUpRight className="h-3 w-3" />
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : !loading ? (
              <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
                <SearchX className="h-8 w-8 text-muted-foreground/50" />
                <p className="text-sm font-semibold text-foreground">
                  No opportunities matched your filters
                </p>
                <Button variant="outline" size="sm" onClick={clearAll}>
                  Clear all filters
                </Button>
              </div>
            ) : null}

            {total > results.length && (
              <div className="mt-3 pt-3 border-t border-border/60 text-center">
                <Button asChild size="sm" variant="outline" className="rounded-full">
                  <Link href={buildDirectoryHref()}>
                    See all {total} matching opportunities
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
