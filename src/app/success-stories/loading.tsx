import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { ShimmerBlock, StoryCardSkeleton } from "@/components/ui/skeletons";

export default function SuccessStoriesLoading() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="bg-liquid-atmosphere flex-1 pt-24 pb-20 sm:pt-28">
        <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
          <div className="liquid-glass-card flex flex-col items-center space-y-4 rounded-3xl px-6 py-12 sm:px-10">
            <ShimmerBlock className="h-6 w-44 rounded-full" />
            <ShimmerBlock className="h-11 w-64 max-w-full rounded-xl" />
            <ShimmerBlock className="h-4 w-full max-w-lg" />
            <div className="flex gap-3 pt-2">
              <ShimmerBlock className="h-10 w-40 rounded-xl" />
              <ShimmerBlock className="h-10 w-40 rounded-xl" />
            </div>
          </div>
          <div className="grid gap-5 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <StoryCardSkeleton key={i} />
            ))}
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
