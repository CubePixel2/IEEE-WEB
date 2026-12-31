import Link from "next/link";
import { Mail, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InstallAppButton } from "@/components/public/pwa-provider";

const CATEGORY_LINKS = [
  { href: "/category/ieee-pes-updates", label: "IEEE & IEEE PES Updates" },
  { href: "/category/emerging-tech-news", label: "Emerging Tech News" },
  { href: "/category/scholarships", label: "Scholarships & Grants" },
  { href: "/category/tech-events-fests-workshops", label: "Events, Fests & Workshops" },
];

const QUICK_LINKS = [
  { href: "/", label: "Home" },
  { href: "/opportunities", label: "Browse All Opportunities" },
  { href: "/saved", label: "Saved Opportunities" },
  { href: "/opportunities?upcoming=true", label: "Upcoming Deadlines" },
  { href: "/opportunities?sort=popular", label: "Most Viewed" },
  { href: "/success-stories", label: "Success Stories" },
  { href: "/newsletter", label: "Weekly Digest" },
  { href: "/about", label: "About Us" },
];

export function SiteFooter() {
  return (
    <footer className="liquid-glass-panel rounded-none border-x-0 border-b-0">
      <div className="mx-auto max-w-7xl px-4 pt-10 pb-[calc(max(1rem,env(safe-area-inset-bottom))+6.5rem)] sm:px-6 sm:pt-14 xl:pb-14 lg:px-8">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-2 lg:grid-cols-12 lg:gap-10">
          {/* Brand & Ecosystem Note */}
          <div className="col-span-2 lg:col-span-4 space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#00629B] text-white dark:bg-sky-500 dark:text-[#051324]">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-5 w-5"
                  aria-hidden="true"
                >
                  <path
                    d="M12 3L20 12L12 21L4 12L12 3Z"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeOpacity="0.6"
                  />
                  <path
                    d="M12 6.5V17.5M9 11.5L12 8.5L15 11.5M9.5 14.5L12 17L14.5 14.5"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <div>
                <p className="font-display text-sm font-bold tracking-tight text-foreground">
                  IEEE Kerala Hub
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Opportunity &amp; Information Hub
                </p>
              </div>
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
              Built for engineering students across Kerala&apos;s IEEE Student Branches and IEEE PES
              chapters—bringing verified calls, grants, emerging tech briefs, and campus events into
              one calm, reliable feed.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              AI-assisted · Human-verified pipeline
            </div>
          </div>

          {/* Categories */}
          <div className="col-span-1 lg:col-span-3 space-y-3">
            <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-foreground">
              Core Tracks
            </h3>
            <ul className="space-y-2.5 text-sm">
              {CATEGORY_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-flex items-center gap-1 text-muted-foreground transition-colors hover:text-primary"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Quick Links */}
          <div className="col-span-1 lg:col-span-2 space-y-3">
            <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-foreground">
              Explore
            </h3>
            <ul className="space-y-2.5 text-sm">
              {QUICK_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-muted-foreground transition-colors hover:text-primary"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Newsletter & Admin CTA */}
          <div className="col-span-2 lg:col-span-3 space-y-4">
            <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-foreground">
              Never Miss a Deadline
            </h3>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Get our curated Monday morning digest with newly verified opportunities across Kerala.
            </p>
            <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col">
              <Button asChild size="sm" className="w-full justify-center">
                <Link href="/newsletter">
                  <Mail className="h-3.5 w-3.5" />
                  Subscribe to Weekly Digest
                </Link>
              </Button>
              <InstallAppButton className="w-full justify-center" />
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} IEEE Opportunity &amp; Information Hub — Kerala. Crafted for
            the student engineering community.
          </p>
          <p className="text-muted-foreground/80">
            Independent student hub referencing official IEEE, PES &amp; institutional announcements.
          </p>
        </div>
      </div>
    </footer>
  );
}
