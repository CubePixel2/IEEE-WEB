import { ShimmerBlock, StatCardSkeleton } from "@/components/ui/skeletons";

export default function AdminDashboardLoading() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <ShimmerBlock className="h-8 w-56 rounded-xl" />
          <ShimmerBlock className="h-4 w-80 max-w-full" />
        </div>
        <div className="flex gap-2">
          <ShimmerBlock className="h-9 w-32 rounded-xl" />
          <ShimmerBlock className="h-9 w-36 rounded-xl" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <StatCardSkeleton key={i} />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="liquid-glass-card space-y-4 rounded-3xl p-5 sm:p-6">
          <ShimmerBlock className="h-5 w-48" />
          {Array.from({ length: 4 }).map((_, i) => (
            <ShimmerBlock key={i} className="h-12 w-full rounded-xl" />
          ))}
        </div>
        <div className="liquid-glass-card space-y-4 rounded-3xl p-5 sm:p-6">
          <ShimmerBlock className="h-5 w-44" />
          {Array.from({ length: 4 }).map((_, i) => (
            <ShimmerBlock key={i} className="h-12 w-full rounded-xl" />
          ))}
        </div>
      </div>
    </div>
  );
}
