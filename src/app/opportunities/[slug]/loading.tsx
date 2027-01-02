import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";

export default function OpportunityDetailLoading() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="w-full max-w-full flex-1 overflow-x-clip">
        <section className="border-b border-border bg-muted/25">
          <div className="mx-auto max-w-5xl space-y-5 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
            <div className="h-4 w-64 max-w-full animate-pulse rounded-md bg-muted/70" />
            <div className="flex gap-2">
              <div className="h-6 w-28 animate-pulse rounded-full bg-muted" />
              <div className="h-6 w-24 animate-pulse rounded-full bg-muted/80" />
            </div>
            <div className="h-10 w-4/5 animate-pulse rounded-xl bg-muted" />
            <div className="flex flex-wrap gap-3 pt-2">
              <div className="h-10 w-44 animate-pulse rounded-xl bg-muted" />
              <div className="h-10 w-24 animate-pulse rounded-full bg-muted/70" />
              <div className="h-10 w-24 animate-pulse rounded-full bg-muted/70" />
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-8">
              <div className="liquid-glass-card h-28 animate-pulse rounded-2xl" />
              <div className="grid gap-3 sm:grid-cols-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className="liquid-glass-card h-20 animate-pulse rounded-2xl"
                  />
                ))}
              </div>
              <div className="liquid-glass-panel h-28 animate-pulse rounded-2xl" />
              <div className="liquid-glass-panel h-64 animate-pulse rounded-2xl" />
            </div>
            <div className="lg:col-span-4">
              <div className="liquid-glass-card h-56 animate-pulse rounded-2xl" />
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
