import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { ShimmerBlock } from "@/components/ui/skeletons";

export default function ProfileLoading() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="bg-liquid-atmosphere flex-1 px-4 pt-24 pb-24 sm:px-6 sm:pt-28 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-6 sm:space-y-8">
          {/* Overview hero skeleton */}
          <div className="liquid-glass-card space-y-6 rounded-3xl p-5 sm:p-8">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center gap-4">
                <ShimmerBlock className="h-16 w-16 shrink-0 rounded-2xl sm:h-20 sm:w-20" />
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <ShimmerBlock className="h-5 w-24 rounded-full" />
                    <ShimmerBlock className="h-5 w-16 rounded-full" />
                  </div>
                  <ShimmerBlock className="h-7 w-48 rounded-lg" />
                  <ShimmerBlock className="h-4 w-56 max-w-full" />
                </div>
              </div>
              <div className="flex gap-2.5">
                <ShimmerBlock className="h-10 w-28 rounded-xl" />
                <ShimmerBlock className="h-10 w-40 rounded-xl" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 border-t border-border/60 pt-5 sm:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <ShimmerBlock key={i} className="h-16 rounded-2xl" />
              ))}
            </div>
          </div>

          {/* Balanced 2-col grid + full-width alerts */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="liquid-glass-card space-y-3 rounded-3xl p-5 sm:p-6 lg:col-span-7">
              <ShimmerBlock className="h-6 w-48" />
              <ShimmerBlock className="h-16 w-full rounded-2xl" />
              <ShimmerBlock className="h-16 w-full rounded-2xl" />
            </div>
            <div className="liquid-glass-card space-y-4 rounded-3xl p-5 sm:p-6 lg:col-span-5">
              <ShimmerBlock className="h-6 w-36" />
              <ShimmerBlock className="h-28 w-full rounded-2xl" />
              <ShimmerBlock className="h-10 w-full rounded-xl" />
            </div>
            <div className="liquid-glass-card space-y-4 rounded-3xl p-5 sm:p-6 lg:col-span-7">
              <ShimmerBlock className="h-6 w-40" />
              <ShimmerBlock className="h-16 w-full rounded-2xl" />
              <ShimmerBlock className="h-16 w-full rounded-2xl" />
              <div className="flex flex-wrap gap-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <ShimmerBlock key={i} className="h-8 w-28 rounded-full" />
                ))}
              </div>
            </div>
            <div className="liquid-glass-card space-y-4 rounded-3xl p-5 sm:p-6 lg:col-span-5">
              <ShimmerBlock className="h-6 w-44" />
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="space-y-1.5 border-b border-border/50 pb-3 last:border-0">
                  <ShimmerBlock className="h-3 w-24" />
                  <ShimmerBlock className="h-4 w-48 max-w-full" />
                </div>
              ))}
            </div>
            <div className="liquid-glass-panel space-y-3 rounded-3xl p-5 sm:p-6 lg:col-span-12">
              <ShimmerBlock className="h-5 w-44" />
              <ShimmerBlock className="h-20 w-full rounded-2xl" />
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
