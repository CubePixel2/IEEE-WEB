"use client";

import * as React from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Search, X, SlidersHorizontal, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Category } from "@/types/database";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label, Switch } from "@/components/ui/controls";

interface FilterBarProps {
  categories?: (Category & { count?: number })[];
  activeCategorySlug?: string;
  showCategoryPills?: boolean;
  className?: string;
}

export function FilterBar({
  categories = [],
  activeCategorySlug,
  showCategoryPills = false,
  className,
}: FilterBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = React.useTransition();

  const currentSearch = searchParams.get("q") ?? "";
  const currentSort = searchParams.get("sort") ?? "newest";
  const currentUpcoming = searchParams.get("upcoming") === "true";

  const [searchValue, setSearchValue] = React.useState(currentSearch);

  React.useEffect(() => {
    setSearchValue(currentSearch);
  }, [currentSearch]);

  const updateParams = React.useCallback(
    (updates: Record<string, string | null>, targetPath?: string) => {
      const next = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([key, value]) => {
        if (value === null || value === "" || value === "false") {
          next.delete(key);
        } else {
          next.set(key, value);
        }
      });
      // Reset to page 1 on filter/sort changes
      next.delete("page");
      const query = next.toString();
      const dest = `${targetPath ?? pathname}${query ? `?${query}` : ""}`;
      startTransition(() => {
        router.push(dest, { scroll: false });
      });
    },
    [pathname, router, searchParams]
  );

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateParams({ q: searchValue.trim() || null });
  };

  const hasActiveFilters =
    Boolean(currentSearch) ||
    currentSort !== "newest" ||
    currentUpcoming ||
    Boolean(showCategoryPills && activeCategorySlug);

  const handleClear = () => {
    setSearchValue("");
    if (showCategoryPills) {
      startTransition(() => {
        router.push("/opportunities", { scroll: false });
      });
    } else {
      startTransition(() => {
        router.push(pathname, { scroll: false });
      });
    }
  };

  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-card p-3.5 shadow-xs space-y-3.5 transition-opacity sm:p-4 sm:space-y-4",
        isPending && "opacity-75",
        className
      )}
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        {/* Search Input */}
        <form onSubmit={handleSearchSubmit} className="relative flex-1" role="search">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            placeholder="Search opportunities, colleges, topics…"
            aria-label="Search opportunities"
            className="h-11 pl-9 pr-20 sm:h-10"
          />
          {searchValue && (
            <button
              type="button"
              onClick={() => {
                setSearchValue("");
                updateParams({ q: null });
              }}
              aria-label="Clear search query"
              className="absolute right-14 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <Button
            type="submit"
            size="sm"
            variant="secondary"
            className="absolute right-1.5 top-1/2 h-7 -translate-y-1/2 px-2.5 text-xs"
          >
            Go
          </Button>
        </form>

        {/* Controls */}
        <div className="grid grid-cols-2 items-center gap-2.5 sm:flex sm:flex-wrap sm:gap-3">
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
                updateParams({ sort: e.target.value === "newest" ? null : e.target.value })
              }
              className="h-10 w-full appearance-none rounded-lg border border-input bg-card pl-8.5 pr-8 text-sm font-medium text-foreground shadow-xs transition-colors hover:bg-secondary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer sm:w-auto"
            >
              <option value="newest">Newest first</option>
              <option value="deadline">Deadline soon</option>
              <option value="popular">Most viewed</option>
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2.5 h-4 w-4 text-muted-foreground"
              aria-hidden="true"
            />
          </div>

          {/* Upcoming only toggle */}
          <div className="flex h-10 items-center justify-center gap-2 rounded-lg border border-input bg-background/60 px-2.5 sm:justify-start sm:gap-2.5 sm:px-3">
            <Switch
              id="upcoming-only-switch"
              checked={currentUpcoming}
              onCheckedChange={(checked) =>
                updateParams({ upcoming: checked ? "true" : null })
              }
            />
            <Label
              htmlFor="upcoming-only-switch"
              className="text-sm font-medium text-foreground cursor-pointer whitespace-nowrap"
            >
              Upcoming only
            </Label>
          </div>

          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleClear}
              className="col-span-2 h-9 text-muted-foreground hover:text-foreground sm:col-span-1 sm:h-10"
            >
              <X className="h-3.5 w-3.5" />
              Clear filters
            </Button>
          )}
        </div>
      </div>

      {/* Category Pills — smooth horizontal swipe strip on mobile */}
      {showCategoryPills && categories.length > 0 && (
        <div
          className="no-scrollbar -mx-1 flex flex-nowrap items-center gap-2 overflow-x-auto border-t border-border/70 px-1 pt-3 pb-0.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
          role="group"
          aria-label="Filter by category"
        >
          <button
            type="button"
            onClick={() => updateParams({ category: null }, "/opportunities")}
            className={cn(
              "shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer sm:py-1",
              !activeCategorySlug
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
            )}
          >
            All Tracks
          </button>
          {categories.map((cat) => {
            const active = activeCategorySlug === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => updateParams({ category: cat.slug }, "/opportunities")}
                className={cn(
                  "inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer sm:py-1",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
                )}
              >
                {cat.name}
                {typeof cat.count === "number" && (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.2 text-[10px]",
                      active ? "bg-white/20 text-primary-foreground" : "bg-muted text-muted-foreground"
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
    </div>
  );
}
