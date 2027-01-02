import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import {
  OpportunityGridSkeleton,
  ShimmerBlock,
} from "@/components/ui/skeletons";

export default function OpportunitiesLoading() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <section className="border-b border-border bg-muted/20">
          <div className="mx-auto max-w-7xl space-y-3 px-4 py-12 sm:px-6 lg:px-8">
            <ShimmerBlock className="h-6 w-36 rounded-full" />
            <ShimmerBlock className="h-10 w-72 max-w-full rounded-xl" />
            <ShimmerBlock className="h-4 w-full max-w-xl" />
          </div>
        </section>

        <section className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
          <div className="liquid-glass-panel space-y-3.5 rounded-2xl p-3.5 sm:p-5">
            <div className="flex flex-col gap-3 lg:flex-row">
              <ShimmerBlock className="h-11 flex-1 rounded-xl sm:h-10" />
              <div className="grid grid-cols-2 gap-2.5 sm:flex">
                <ShimmerBlock className="h-11 w-full rounded-xl sm:h-10 sm:w-36" />
                <ShimmerBlock className="h-11 w-full rounded-xl sm:h-10 sm:w-36" />
              </div>
            </div>
            <div className="flex gap-2 overflow-hidden border-t border-border/60 pt-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <ShimmerBlock key={i} className="h-8 w-28 shrink-0 rounded-full sm:h-7" />
              ))}
            </div>
          </div>
          <ShimmerBlock className="h-4 w-48" />
          <OpportunityGridSkeleton count={6} />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
