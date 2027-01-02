import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";

export default function OpportunitiesLoading() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <section className="border-b border-border bg-muted/20">
          <div className="mx-auto max-w-7xl space-y-3 px-4 py-12 sm:px-6 lg:px-8">
            <div className="h-6 w-36 animate-pulse rounded-full bg-muted" />
            <div className="h-10 w-72 max-w-full animate-pulse rounded-xl bg-muted" />
            <div className="h-4 w-full max-w-xl animate-pulse rounded-lg bg-muted/70" />
          </div>
        </section>

        <section className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
          <div className="liquid-glass-card h-28 w-full animate-pulse rounded-3xl" />
          <div className="h-4 w-48 animate-pulse rounded-md bg-muted/70" />
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="liquid-glass-card h-64 animate-pulse rounded-2xl p-5"
              />
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
