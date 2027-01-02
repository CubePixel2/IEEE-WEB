import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import {
  OpportunityGridSkeleton,
  ShimmerBlock,
} from "@/components/ui/skeletons";

export default function CategoryLoading() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <section className="border-b border-border bg-muted/20">
          <div className="mx-auto max-w-7xl space-y-5 px-4 py-12 sm:px-6 lg:px-8">
            <ShimmerBlock className="h-4 w-56 max-w-full" />
            <div className="flex items-start gap-4">
              <ShimmerBlock className="h-14 w-14 shrink-0 rounded-2xl" />
              <div className="flex-1 space-y-2.5">
                <ShimmerBlock className="h-9 w-72 max-w-full rounded-xl" />
                <ShimmerBlock className="h-4 w-full max-w-xl" />
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
          <div className="liquid-glass-panel space-y-3 rounded-2xl p-3.5 sm:p-5">
            <ShimmerBlock className="h-11 w-full rounded-xl sm:h-10" />
            <div className="flex gap-2 overflow-hidden pt-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <ShimmerBlock key={i} className="h-8 w-24 shrink-0 rounded-full sm:h-7" />
              ))}
            </div>
          </div>
          <OpportunityGridSkeleton count={6} />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
