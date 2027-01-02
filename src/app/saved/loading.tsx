import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import {
  OpportunityGridSkeleton,
  ShimmerBlock,
} from "@/components/ui/skeletons";

export default function SavedLoading() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="bg-liquid-atmosphere flex-1">
        <section className="border-b border-border/70">
          <div className="mx-auto max-w-7xl space-y-3 px-4 py-12 sm:px-6 lg:px-8">
            <ShimmerBlock className="h-6 w-32 rounded-full" />
            <ShimmerBlock className="h-10 w-64 max-w-full rounded-xl" />
            <ShimmerBlock className="h-4 w-full max-w-lg" />
          </div>
        </section>
        <section className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <ShimmerBlock className="h-6 w-36 rounded-full" />
            <ShimmerBlock className="h-4 w-24" />
          </div>
          <OpportunityGridSkeleton count={6} />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
