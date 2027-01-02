import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { ShimmerBlock } from "@/components/ui/skeletons";

export default function OpportunityDetailLoading() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="w-full max-w-full flex-1 overflow-x-clip">
        <section className="border-b border-border bg-muted/25">
          <div className="mx-auto max-w-5xl space-y-5 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
            <ShimmerBlock className="h-4 w-64 max-w-full" />
            <div className="flex flex-wrap gap-2">
              <ShimmerBlock className="h-6 w-28 rounded-full" />
              <ShimmerBlock className="h-6 w-24 rounded-full" />
              <ShimmerBlock className="h-6 w-20 rounded-full" />
            </div>
            <div className="space-y-2.5">
              <ShimmerBlock className="h-9 w-11/12 rounded-xl" />
              <ShimmerBlock className="h-9 w-2/3 rounded-xl" />
            </div>
            <div className="flex flex-wrap gap-3 pt-2">
              <ShimmerBlock className="h-10 w-44 rounded-xl" />
              <ShimmerBlock className="h-10 w-24 rounded-full" />
              <ShimmerBlock className="h-10 w-24 rounded-full" />
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="min-w-0 space-y-6 lg:col-span-8">
              {/* Countdown panel skeleton */}
              <div className="liquid-glass-card flex flex-col gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                <div className="flex items-start gap-3">
                  <ShimmerBlock className="h-10 w-10 shrink-0 rounded-xl" />
                  <div className="space-y-2">
                    <ShimmerBlock className="h-4 w-24 rounded-full" />
                    <ShimmerBlock className="h-6 w-40 rounded-md" />
                    <ShimmerBlock className="h-3 w-36" />
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <ShimmerBlock key={i} className="h-14 min-w-0 rounded-xl sm:w-[62px]" />
                  ))}
                </div>
              </div>

              {/* Info cards skeleton */}
              <div className="grid gap-3 sm:grid-cols-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="liquid-glass-card flex items-start gap-3 rounded-2xl p-4">
                    <ShimmerBlock className="h-9 w-9 shrink-0 rounded-xl" />
                    <div className="flex-1 space-y-1.5">
                      <ShimmerBlock className="h-3 w-20" />
                      <ShimmerBlock className="h-4 w-3/4" />
                    </div>
                  </div>
                ))}
              </div>

              {/* Quick Summary skeleton */}
              <div className="liquid-glass-panel space-y-2.5 rounded-2xl p-4 sm:p-5">
                <ShimmerBlock className="h-3 w-28" />
                <ShimmerBlock className="h-4 w-full" />
                <ShimmerBlock className="h-4 w-5/6" />
              </div>

              {/* Full Details skeleton */}
              <div className="liquid-glass-panel space-y-3 rounded-2xl p-4 sm:p-8">
                <ShimmerBlock className="h-6 w-36" />
                <ShimmerBlock className="h-4 w-full" />
                <ShimmerBlock className="h-4 w-11/12" />
                <ShimmerBlock className="h-4 w-4/5" />
                <ShimmerBlock className="h-4 w-10/12" />
              </div>
            </div>

            <div className="lg:col-span-4">
              <div className="liquid-glass-card space-y-4 rounded-2xl p-5">
                <div className="flex items-center gap-3">
                  <ShimmerBlock className="h-9 w-9 rounded-xl" />
                  <div className="space-y-1.5">
                    <ShimmerBlock className="h-4 w-28" />
                    <ShimmerBlock className="h-3 w-36" />
                  </div>
                </div>
                <ShimmerBlock className="h-10 w-full rounded-xl" />
                <ShimmerBlock className="h-10 w-full rounded-xl" />
              </div>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
