import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";

export default function ProfileLoading() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="bg-liquid-atmosphere flex-1 px-4 pt-24 pb-24 sm:px-6 sm:pt-28 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-6 sm:space-y-8">
          <div className="liquid-glass-card h-48 animate-pulse rounded-3xl" />
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="liquid-glass-card h-72 animate-pulse rounded-3xl lg:col-span-7" />
            <div className="liquid-glass-card h-72 animate-pulse rounded-3xl lg:col-span-5" />
            <div className="liquid-glass-card h-80 animate-pulse rounded-3xl lg:col-span-7" />
            <div className="liquid-glass-card h-80 animate-pulse rounded-3xl lg:col-span-5" />
            <div className="liquid-glass-panel h-36 animate-pulse rounded-3xl lg:col-span-12" />
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
