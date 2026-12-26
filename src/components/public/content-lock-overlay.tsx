import Link from "next/link";
import { Lock, Sparkles, ArrowRight, ShieldCheck, CheckCircle2, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface ContentLockOverlayProps {
  returnPath: string;
  authenticated: boolean;
  statusLabel: string;
  reason: string;
}

/**
 * Beautiful locked state UI with blurred redacted placeholder lines.
 * Real full_content and external URLs are NEVER passed into this component,
 * preventing DOM/DevTools inspection bypass.
 */
export function ContentLockOverlay({
  returnPath,
  authenticated,
  statusLabel,
  reason,
}: ContentLockOverlayProps) {
  const subscribeHref = `/subscription?next=${encodeURIComponent(returnPath)}`;
  const loginHref = `/login?next=${encodeURIComponent(returnPath)}`;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-primary/25 bg-card p-6 sm:p-8 shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
        <h2 className="font-display text-lg font-bold tracking-tight text-foreground">
          Full Details &amp; Application Links
        </h2>
        <Badge
          variant="warning"
          className="inline-flex items-center gap-1"
        >
          <Lock className="h-3 w-3" aria-hidden="true" />
          Locked
        </Badge>
      </div>

      {/* Blurred redacted preview lines (no real secret content in DOM) */}
      <div className="relative mt-5 min-h-[300px] sm:min-h-[270px]">
        <div
          aria-hidden="true"
          className="select-none pointer-events-none space-y-4 blur-[5px] opacity-65"
        >
          <div className="space-y-2">
            <div className="h-5 w-44 rounded-md bg-foreground/20" />
            <div className="h-3.5 w-full rounded bg-muted-foreground/25" />
            <div className="h-3.5 w-11/12 rounded bg-muted-foreground/25" />
            <div className="h-3.5 w-4/5 rounded bg-muted-foreground/25" />
          </div>
          <div className="space-y-2 pt-2">
            <div className="h-5 w-36 rounded-md bg-foreground/20" />
            <div className="h-3.5 w-5/6 rounded bg-muted-foreground/20" />
            <div className="h-3.5 w-3/4 rounded bg-muted-foreground/20" />
            <div className="h-3.5 w-4/6 rounded bg-muted-foreground/20" />
          </div>
          <div className="space-y-2 pt-2">
            <div className="h-5 w-48 rounded-md bg-foreground/20" />
            <div className="h-3.5 w-full rounded bg-muted-foreground/20" />
            <div className="h-10 w-52 rounded-xl bg-primary/35 mt-3" />
          </div>
        </div>

        {/* Frosted glass Call-To-Action overlay */}
        <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-gradient-to-b from-card/55 via-card/85 to-card/95 backdrop-blur-[2px] p-2 sm:p-4">
          <div className="w-full max-w-md rounded-2xl border border-primary/30 bg-card/95 p-6 text-center shadow-xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#00629B] to-sky-500 text-white shadow-md">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>

            <Badge variant="outline" className="mt-3 border-primary/30 text-primary">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              {statusLabel}
            </Badge>

            <h3 className="mt-3 font-display text-xl font-bold tracking-tight text-foreground">
              Subscribe to view full details
            </h3>

            <p className="mt-2 text-xs sm:text-sm leading-relaxed text-muted-foreground">
              {reason}
            </p>

            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
              <Button asChild size="default" className="shadow-sm">
                <Link href={subscribeHref}>
                  Subscribe to view full details
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              {!authenticated && (
                <Button asChild variant="outline" size="default">
                  <Link href={loginHref}>
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    Sign in
                  </Link>
                </Button>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                Verified opportunities
              </span>
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3 w-3 text-primary" />
                Instant unlock
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
