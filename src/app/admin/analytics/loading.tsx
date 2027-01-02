import { ShimmerBlock, StatCardSkeleton } from "@/components/ui/skeletons";

export default function AnalyticsLoading() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <ShimmerBlock className="h-3.5 w-32" />
          <ShimmerBlock className="h-8 w-56 rounded-xl" />
          <ShimmerBlock className="h-4 w-80 max-w-full" />
        </div>
        <ShimmerBlock className="h-6 w-32 rounded-full" />
      </div>

      {/* 5 KPI Skeletons */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <StatCardSkeleton key={i} />
        ))}
      </div>

      {/* Chart Skeletons */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="liquid-glass-card space-y-4 rounded-3xl p-5 sm:p-6 lg:col-span-7">
          <ShimmerBlock className="h-5 w-48" />
          <ShimmerBlock className="h-64 w-full rounded-2xl" />
        </div>
        <div className="liquid-glass-card space-y-4 rounded-3xl p-5 sm:p-6 lg:col-span-5">
          <ShimmerBlock className="h-5 w-48" />
          <ShimmerBlock className="h-64 w-full rounded-2xl" />
        </div>
      </div>

      {/* Tables & Activity Skeletons */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="liquid-glass-card space-y-3 rounded-3xl p-5 sm:p-6">
          <ShimmerBlock className="h-5 w-52" />
          {Array.from({ length: 5 }).map((_, i) => (
            <ShimmerBlock key={i} className="h-11 w-full rounded-xl" />
          ))}
        </div>
        <div className="liquid-glass-card space-y-3 rounded-3xl p-5 sm:p-6">
          <ShimmerBlock className="h-5 w-48" />
          {Array.from({ length: 5 }).map((_, i) => (
            <ShimmerBlock key={i} className="h-11 w-full rounded-xl" />
          ))}
        </div>
      </div>
    </div>
  );
}
