import {
  OpportunityGridSkeleton,
  ShimmerBlock,
  SpotlightCardSkeleton,
} from "@/components/ui/skeletons";

export default function Loading() {
  return (
    <div className="min-h-screen bg-background bg-ieee-grid">
      {/* Header placeholder */}
      <div className="h-16 w-full px-4 sm:px-6 lg:px-8">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <ShimmerBlock className="h-9 w-9 rounded-[9px]" />
            <div className="space-y-1.5">
              <ShimmerBlock className="h-3.5 w-28" />
              <ShimmerBlock className="h-2.5 w-24" />
            </div>
          </div>
          <div className="hidden items-center gap-2 rounded-full p-1 liquid-glass-capsule xl:flex">
            <ShimmerBlock className="h-7 w-16 rounded-full" />
            <ShimmerBlock className="h-7 w-20 rounded-full" />
            <ShimmerBlock className="h-7 w-16 rounded-full" />
            <ShimmerBlock className="h-7 w-20 rounded-full" />
            <ShimmerBlock className="h-7 w-16 rounded-full" />
          </div>
          <div className="flex items-center gap-2">
            <ShimmerBlock className="h-9 w-9 rounded-full" />
            <ShimmerBlock className="h-9 w-24 rounded-full" />
          </div>
        </div>
      </div>

      {/* Hero + Spotlight skeleton */}
      <div className="mx-auto max-w-7xl px-4 pt-10 pb-12 sm:px-6 sm:pt-14 lg:px-8">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-5 lg:col-span-7">
            <ShimmerBlock className="h-7 w-64 max-w-full rounded-full" />
            <div className="space-y-3">
              <ShimmerBlock className="h-10 w-11/12 rounded-xl sm:h-12" />
              <ShimmerBlock className="h-10 w-4/5 rounded-xl sm:h-12" />
              <ShimmerBlock className="h-10 w-2/5 rounded-xl sm:h-12" />
            </div>
            <div className="space-y-2 pt-1">
              <ShimmerBlock className="h-4 w-full max-w-xl" />
              <ShimmerBlock className="h-4 w-3/4 max-w-lg" />
            </div>
            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
              <ShimmerBlock className="h-11 w-full rounded-xl sm:w-48" />
              <ShimmerBlock className="h-11 w-full rounded-xl sm:w-40" />
            </div>
          </div>

          <div className="lg:col-span-5">
            <SpotlightCardSkeleton />
          </div>
        </div>

        {/* Search panel skeleton */}
        <div className="mx-auto mt-10 max-w-5xl">
          <div className="liquid-glass-panel space-y-3 rounded-3xl p-3.5 sm:p-5">
            <ShimmerBlock className="h-12 w-full rounded-2xl" />
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-2.5">
              <ShimmerBlock className="col-span-2 h-11 rounded-xl sm:col-span-1 sm:h-10" />
              <ShimmerBlock className="h-11 rounded-xl sm:h-10" />
              <ShimmerBlock className="h-11 rounded-xl sm:h-10" />
            </div>
          </div>
        </div>

        {/* Opportunity Cards skeleton */}
        <div className="mt-12 space-y-6">
          <div className="space-y-2">
            <ShimmerBlock className="h-3.5 w-28" />
            <ShimmerBlock className="h-8 w-64 max-w-full rounded-xl" />
          </div>
          <OpportunityGridSkeleton count={6} />
        </div>
      </div>
    </div>
  );
}
