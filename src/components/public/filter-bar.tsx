"use client";

import * as React from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import {
  CalendarClock,
  ChevronDown,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DEADLINE_OPTIONS,
  getDeadlineLabel,
  getSortLabel,
  parseDeadlineFilter,
  parseSortOption,
  SORT_OPTIONS,
  type DeadlineFilter,
  type SortOption,
} from "@/lib/search-filters";
import type { Category } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface FilterBarProps {
  categories?: (Category & { count?: number })[];
  activeCategorySlug?: string;
  showCategoryPills?: boolean;
  totalCount?: number;
  className?: string;
}

export function FilterBar({
  categories = [],
  activeCategorySlug,
  showCategoryPills = false,
  totalCount,
  className,
}: FilterBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = React.useTransition();

  const currentSearch = searchParams.get("q") ?? "";
  const currentSort = parseSortOption(searchParams.get("sort"));
  const currentDeadline = parseDeadlineFilter(
    searchParams.get("deadline"),
    searchParams.get("upcoming")
  );
  const currentCategory = activeCategorySlug ?? searchParams.get("category") ?? "";

  const [searchValue, setSearchValue] = React.useState(currentSearch);

  React.useEffect(() => {
    setSearchValue(currentSearch);
  }, [currentSearch]);

  const updateParams = React.useCallback(
    (
      updates: Record<string, string | null>,
      targetPath?: string,
      replace = false
    ) => {
      const next = new URLSearchParams(searchParams.toString());
      // Always normalize legacy upcoming param when deadline changes
      if ("deadline" in updates) {
        next.delete("upcoming");
      }
      Object.entries(updates).forEach(([key, value]) => {
        if (value === null || value === "" || value === "all" || value === "false") {
          next.delete(key);
        } else {
          next.set(key, value);
        }
      });
      next.delete("page");
      const query = next.toString();
      const dest = `${targetPath ?? pathname}${query ? `?${query}` : ""}`;
      startTransition(() => {
        if (replace) {
          router.replace(dest, { scroll: false });
        } else {
          router.push(dest, { scroll: false });
        }
      });
    },
    [pathname, router, searchParams]
  );

  // Fast live search while typing (debounced 280ms)
  React.useEffect(() => {
    if (searchValue.trim() === currentSearch.trim()) return;
    const timer = window.setTimeout(() => {
      updateParams({ q: searchValue.trim() || null }, undefined, true);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [searchValue, currentSearch, updateParams]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateParams({ q: searchValue.trim() || null });
  };

  const hasActiveFilters =
    Boolean(currentSearch) ||
    currentSort !== "newest" ||
    currentDeadline !== "all" ||
    Boolean(showCategoryPills && currentCategory);

  const handleClearAll = () => {
    setSearchValue("");
    startTransition(() => {
      router.push(showCategoryPills ? "/opportunities" : pathname, { scroll: false });
    });
  };

  const activeCategoryName = categories.find((c) => c.slug === currentCategory)?.name;

  return (
    <div
      className={cn(
        "liquid-glass-panel glow-border rounded-2xl p-3.5 space-y-3.5 transition-opacity sm:p-5 sm:space-y-4",
        isPending && "opacity-80",
        className
      )}
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        {/* Global Search Input */}
        <form onSubmit={handleSearchSubmit} className="relative flex-1" role="search">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-primary"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            placeholder="Search title, summary, content, college, or organizer…"
            aria-label="Search opportunities"
            className="h-11 rounded-xl border-white/75 bg-white/70 pl-10 pr-20 backdrop-blur-md sm:h-10 dark:border-sky-300/20 dark:bg-[#0b1a30]/70"
          />
          {searchValue && (
            <button
              type="button"
              onClick={() => {
                setSearchValue("");
                updateParams({ q: null });
              }}
              aria-label="Clear search query"
              className="absolute right-[3.75rem] top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer sm:right-14 sm:p-1"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <Button
            type="submit"
            size="sm"
            variant="secondary"
            className="absolute right-1.5 top-1/2 h-8 -translate-y-1/2 rounded-lg px-3 text-xs font-semibold sm:h-7 sm:px-2.5"
          >
            Go
          </Button>
        </form>

        {/* Controls: Deadline + Sort */}
        <div className="grid grid-cols-2 items-center gap-2.5 sm:flex sm:flex-wrap sm:gap-2.5">
          {/* Deadline Filter */}
          <div className="relative flex items-center">
            <CalendarClock
              className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            <select
              aria-label="Filter by deadline"
              value={currentDeadline}
              onChange={(e) =>
                updateParams({
                  deadline:
                    e.target.value === "all" ? null : (e.target.value as DeadlineFilter),
                })
              }
              className="h-11 w-full appearance-none rounded-xl border border-white/75 bg-white/65 pl-8.5 pr-8 text-[13px] font-semibold text-foreground shadow-xs backdrop-blur-md transition-colors hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer sm:h-10 sm:w-auto sm:text-sm dark:border-sky-300/20 dark:bg-[#0b1a30]/70 dark:hover:bg-[#112645]/85"
            >
              {DEADLINE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2.5 h-4 w-4 text-muted-foreground"
              aria-hidden="true"
            />
          </div>

          {/* Sort Select */}
          <div className="relative flex items-center">
            <SlidersHorizontal
              className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            <select
              aria-label="Sort opportunities"
              value={currentSort}
              onChange={(e) =>
                updateParams({
                  sort:
                    e.target.value === "newest" ? null : (e.target.value as SortOption),
                })
              }
              className="h-11 w-full appearance-none rounded-xl border border-white/75 bg-white/65 pl-8.5 pr-8 text-[13px] font-semibold text-foreground shadow-xs backdrop-blur-md transition-colors hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer sm:h-10 sm:w-auto sm:text-sm dark:border-sky-300/20 dark:bg-[#0b1a30]/70 dark:hover:bg-[#112645]/85"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2.5 h-4 w-4 text-muted-foreground"
              aria-hidden="true"
            />
          </div>
        </div>
      </div>

      {/* Category Pills — smooth horizontal swipe strip on mobile */}
      {showCategoryPills && categories.length > 0 && (
        <div
          className="no-scrollbar -mx-1 flex flex-nowrap items-center gap-2 overflow-x-auto border-t border-border/60 px-1 pt-3 pb-0.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
          role="group"
          aria-label="Filter by category"
        >
          <button
            type="button"
            onClick={() => updateParams({ category: null }, "/opportunities")}
            className={cn(
              "shrink-0 whitespace-nowrap rounded-full border px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer sm:px-3 sm:py-1",
              !currentCategory
                ? "liquid-glass-cta border-primary text-white dark:text-[#051324]"
                : "border-white/65 bg-white/55 text-muted-foreground hover:border-primary/40 hover:text-foreground dark:border-sky-300/15 dark:bg-[#0b1a30]/55"
            )}
          >
            All Categories
          </button>
          {categories.map((cat) => {
            const active = currentCategory === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => updateParams({ category: cat.slug }, "/opportunities")}
                className={cn(
                  "inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer sm:px-3 sm:py-1",
                  active
                    ? "liquid-glass-cta border-primary text-white dark:text-[#051324]"
                    : "border-white/65 bg-white/55 text-muted-foreground hover:border-primary/40 hover:text-foreground dark:border-sky-300/15 dark:bg-[#0b1a30]/55"
                )}
              >
                {cat.name}
                {typeof cat.count === "number" && (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.2 text-[10px]",
                      active
                        ? "bg-white/25 text-white dark:text-[#051324]"
                        : "bg-muted/80 text-muted-foreground"
                    )}
                  >
                    {cat.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Active Filter Chips + Result Count + Clear All */}
      {(hasActiveFilters || typeof totalCount === "number") && (
        <div className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-3">
          {typeof totalCount === "number" && (
            <Badge variant="secondary" className="text-[11px] font-semibold tabular-nums">
              {totalCount} {totalCount === 1 ? "opportunity" : "opportunities"} found
            </Badge>
          )}
          {currentSearch && (
            <button
              type="button"
              onClick={() => {
                setSearchValue("");
                updateParams({ q: null });
              }}
              className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary cursor-pointer"
            >
              Search: “{currentSearch}”
              <X className="h-3 w-3" />
            </button>
          )}
          {showCategoryPills && activeCategoryName && (
            <button
              type="button"
              onClick={() => updateParams({ category: null }, "/opportunities")}
              className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary cursor-pointer"
            >
              {activeCategoryName}
              <X className="h-3 w-3" />
            </button>
          )}
          {currentDeadline !== "all" && (
            <button
              type="button"
              onClick={() => updateParams({ deadline: null })}
              className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary cursor-pointer"
            >
              {getDeadlineLabel(currentDeadline)}
              <X className="h-3 w-3" />
            </button>
          )}
          {currentSort !== "newest" && (
            <button
              type="button"
              onClick={() => updateParams({ sort: null })}
              className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary cursor-pointer"
            >
              Sort: {getSortLabel(currentSort)}
              <X className="h-3 w-3" />
            </button>
          )}
          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleClearAll}
              className="ml-auto h-7 rounded-full px-2.5 text-xs font-semibold text-muted-foreground hover:text-destructive"
            >
              <X className="h-3 w-3" />
              Clear all filters
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
