import Link from "next/link";
import { Compass, Home, Search } from "lucide-react";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main
        id="main-content"
        className="flex flex-1 items-center justify-center bg-ieee-grid px-4 py-20"
      >
        <div className="max-w-lg rounded-3xl border border-border bg-card/95 p-10 text-center shadow-sm backdrop-blur-xs">
          <p className="font-display text-6xl font-extrabold tracking-tight text-[#00629B] dark:text-sky-400">
            404
          </p>
          <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-foreground">
            Page or opportunity not found
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
            The link you followed may have moved, expired, or never existed. Explore our latest
            verified IEEE Kerala opportunities instead.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Button asChild>
              <Link href="/">
                <Home className="h-4 w-4" aria-hidden="true" />
                Back to Home
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/opportunities">
                <Compass className="h-4 w-4" aria-hidden="true" />
                Browse Opportunities
              </Link>
            </Button>
          </div>
          <div className="mt-6 border-t border-border pt-4">
            <Link
              href="/opportunities"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-primary"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              Search the verified Kerala student directory
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
