import { cn } from "@/lib/utils";

/**
 * GPU-composited Liquid Glass shimmer block matching light & dark themes.
 */
export function ShimmerBlock({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("skeleton-shimmer rounded-lg", className)}
    />
  );
}

/**
 * Exact-shape skeleton mirroring OpportunityCard to eliminate layout shift.
 */
export function OpportunityCardSkeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "liquid-glass-card flex h-full flex-col rounded-2xl p-4 sm:p-5",
        className
      )}
    >
      {/* Top pills + Share/Save buttons */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <ShimmerBlock className="h-5 w-24 rounded-full" />
          <ShimmerBlock className="h-5 w-20 rounded-full" />
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <ShimmerBlock className="h-9 w-9 rounded-full sm:h-8 sm:w-8" />
          <ShimmerBlock className="h-9 w-9 rounded-full sm:h-8 sm:w-8" />
        </div>
      </div>

      {/* Title & Summary */}
      <div className="mt-3 flex-1 space-y-2 sm:mt-4">
        <ShimmerBlock className="h-5 w-11/12 rounded-md" />
        <ShimmerBlock className="h-5 w-2/3 rounded-md" />
        <div className="space-y-1.5 pt-1">
          <ShimmerBlock className="h-3.5 w-full rounded-md" />
          <ShimmerBlock className="h-3.5 w-4/5 rounded-md" />
        </div>
      </div>

      {/* Metadata */}
      <div className="mt-4 space-y-2">
        <ShimmerBlock className="h-3.5 w-1/2 rounded-md" />
        <div className="flex items-center gap-3">
          <ShimmerBlock className="h-3.5 w-28 rounded-md" />
          <ShimmerBlock className="h-3.5 w-24 rounded-md" />
        </div>
      </div>

      {/* Footer Tags + Details CTA */}
      <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/60 pt-3.5">
        <div className="flex items-center gap-1.5">
          <ShimmerBlock className="h-5 w-14 rounded-md" />
          <ShimmerBlock className="h-5 w-16 rounded-md" />
        </div>
        <ShimmerBlock className="h-3.5 w-14 rounded-md" />
      </div>
    </div>
  );
}

/**
 * Responsive grid of OpportunityCardSkeletons.
 */
export function OpportunityGridSkeleton({
  count = 6,
  className,
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div className={cn("grid gap-6 md:grid-cols-2 lg:grid-cols-3", className)}>
      {Array.from({ length: count }).map((_, i) => (
        <OpportunityCardSkeleton key={i} />
      ))}
    </div>
  );
}

/**
 * Exact-shape skeleton mirroring the hero Spotlight Highlights card.
 */
export function SpotlightCardSkeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("liquid-glass-card rounded-3xl p-4 sm:p-5", className)}
    >
      <div className="mb-4 flex items-center justify-between">
        <ShimmerBlock className="h-3.5 w-36 rounded-md" />
        <ShimmerBlock className="h-3.5 w-14 rounded-md" />
      </div>
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="rounded-2xl border border-white/60 bg-white/45 p-3.5 sm:p-4 dark:border-sky-300/12 dark:bg-[#0d1f38]/40"
          >
            <div className="flex items-center justify-between gap-2">
              <ShimmerBlock className="h-4.5 w-20 rounded-full" />
              <ShimmerBlock className="h-4 w-16 rounded-full" />
            </div>
            <ShimmerBlock className="mt-2.5 h-4 w-11/12 rounded-md" />
            <ShimmerBlock className="mt-1.5 h-4 w-2/3 rounded-md" />
            <div className="mt-2.5 flex items-center justify-between">
              <ShimmerBlock className="h-3 w-24 rounded-md" />
              <ShimmerBlock className="h-3 w-10 rounded-md" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Compact 2-column skeleton mirroring live results inside HomeSearchBar.
 */
export function SearchResultsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div aria-hidden="true" className="grid gap-2.5 sm:grid-cols-2">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="flex flex-col justify-between gap-2.5 rounded-2xl border border-border/60 bg-background/50 p-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <ShimmerBlock className="h-4.5 w-20 rounded-full" />
            <ShimmerBlock className="h-3.5 w-14 rounded-full" />
          </div>
          <div className="space-y-1.5">
            <ShimmerBlock className="h-4 w-5/6 rounded-md" />
            <ShimmerBlock className="h-3 w-full rounded-md" />
          </div>
          <div className="flex items-center justify-between">
            <ShimmerBlock className="h-3 w-24 rounded-md" />
            <ShimmerBlock className="h-3 w-10 rounded-md" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Exact-shape skeleton mirroring Admin / Analytics KPI stat cards.
 */
export function StatCardSkeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("liquid-glass-card rounded-2xl p-5", className)}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 space-y-2">
          <ShimmerBlock className="h-3 w-24 rounded-md" />
          <ShimmerBlock className="h-7 w-16 rounded-lg" />
          <ShimmerBlock className="h-2.5 w-28 rounded-md" />
        </div>
        <ShimmerBlock className="h-10 w-10 shrink-0 rounded-xl" />
      </div>
    </div>
  );
}

/**
 * Exact-shape skeleton mirroring SuccessStoryCard testimonials.
 */
export function StoryCardSkeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "liquid-glass-card flex h-full min-h-[228px] flex-col justify-between rounded-3xl p-5 sm:p-6",
        className
      )}
    >
      <div className="space-y-4">
        <ShimmerBlock className="h-5 w-24 rounded-full" />
        <div className="space-y-2">
          <ShimmerBlock className="h-4 w-full rounded-md" />
          <ShimmerBlock className="h-4 w-11/12 rounded-md" />
          <ShimmerBlock className="h-4 w-3/4 rounded-md" />
        </div>
      </div>
      <div className="mt-6 flex items-center gap-3 border-t border-border/60 pt-4">
        <ShimmerBlock className="h-10 w-10 shrink-0 rounded-full" />
        <div className="flex-1 space-y-1.5">
          <ShimmerBlock className="h-3.5 w-28 rounded-md" />
          <ShimmerBlock className="h-3 w-36 rounded-md" />
        </div>
      </div>
    </div>
  );
}
