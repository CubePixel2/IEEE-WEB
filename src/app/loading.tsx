import { Skeleton } from "@/components/ui/input";

export default function Loading() {
  return (
    <div className="min-h-screen bg-background bg-ieee-grid">
      {/* Glass header skeleton */}
      <div className="liquid-glass h-16 w-full border-x-0 border-t-0 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 w-9 rounded-xl" />
            <div className="space-y-1.5">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-2.5 w-20" />
            </div>
          </div>
          <div className="hidden items-center gap-3 lg:flex">
            <Skeleton className="h-7 w-16 rounded-full" />
            <Skeleton className="h-7 w-24 rounded-full" />
            <Skeleton className="h-7 w-20 rounded-full" />
            <Skeleton className="h-7 w-20 rounded-full" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-9 rounded-full" />
            <Skeleton className="h-9 w-24 rounded-full" />
          </div>
        </div>
      </div>

      {/* Center orbital loading pulse */}
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 space-y-12">
        <div className="flex flex-col items-center justify-center py-6 text-center">
          <div className="relative flex h-14 w-14 items-center justify-center">
            <span className="absolute inset-0 rounded-full border-2 border-[#00629B]/20 dark:border-sky-400/20" />
            <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-[#00629B] border-r-emerald-500 dark:border-t-sky-400" />
            <span className="h-3 w-3 animate-pulse rounded-full bg-[#00629B] dark:bg-sky-400" />
          </div>
          <p className="mt-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Loading IEEE Kerala Hub
          </p>
        </div>

        {/* Liquid glass skeleton cards */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="liquid-glass-card rounded-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <Skeleton className="h-5 w-24 rounded-full" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
              <Skeleton className="h-5 w-5/6" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
              <div className="flex items-center justify-between border-t border-border/60 pt-4">
                <Skeleton className="h-3.5 w-28" />
                <Skeleton className="h-3.5 w-16" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
