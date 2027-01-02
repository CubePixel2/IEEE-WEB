import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";

export default function CategoryLoading() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <section className="border-b border-border bg-muted/20">
          <div className="mx-auto max-w-7xl space-y-5 px-4 py-12 sm:px-6 lg:px-8">
            <div className="h-4 w-56 max-w-full animate-pulse rounded-md bg-muted/70" />
            <div className="flex items-start gap-4">
              <div className="h-14 w-14 shrink-0 animate-pulse rounded-2xl bg-muted" />
              <div className="flex-1 space-y-2.5">
                <div className="h-9 w-72 max-w-full animate-pulse rounded-xl bg-muted" />
                <div className="h-4 w-full max-w-xl animate-pulse rounded-lg bg-muted/70" />
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
          <div className="liquid-glass-card h-24 w-full animate-pulse rounded-3xl" />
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
