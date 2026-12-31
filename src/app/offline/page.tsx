"use client";

import Link from "next/link";
import { RefreshCw, WifiOff, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function OfflinePage() {
  return (
    <main className="bg-liquid-atmosphere flex min-h-screen flex-col items-center justify-center px-4 py-16 text-center">
      <div className="liquid-glass-card relative max-w-md overflow-hidden rounded-3xl p-8 sm:p-10">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#00629B] via-sky-400 to-emerald-400"
        />

        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/12 text-primary">
          <WifiOff className="h-7 w-7" aria-hidden="true" />
        </div>

        <h1 className="mt-5 font-display text-2xl font-extrabold tracking-tight text-foreground">
          You&apos;re offline
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
          IEEE Kerala Hub couldn&apos;t reach the network right now. Reconnect to browse the latest verified opportunities, or retry below.
        </p>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Button
            type="button"
            onClick={() => window.location.reload()}
            className="bg-[#00629B] text-white hover:bg-[#004f7c] dark:bg-sky-500 dark:text-[#051324] dark:hover:bg-sky-400"
          >
            <RefreshCw className="h-4 w-4" />
            Try Again
          </Button>
          <Button asChild variant="outline" className="liquid-glass-panel">
            <Link href="/">
              <Home className="h-4 w-4" />
              Go Home
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
