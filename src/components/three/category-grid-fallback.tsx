"use client";

import { cn } from "@/lib/utils";

/**
 * Minimal ambient shimmer shown while the category grid decides whether to load WebGL.
 */
export function CategoryGridSkeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none relative h-full w-full overflow-hidden",
        className
      )}
    >
      <div className="absolute -left-8 top-8 h-40 w-40 animate-pulse rounded-full bg-[#00629B]/10 blur-3xl dark:bg-sky-500/12" />
      <div className="absolute -right-8 bottom-6 h-40 w-40 animate-pulse rounded-full bg-emerald-400/10 blur-3xl dark:bg-emerald-400/12" />
    </div>
  );
}

/**
 * Lightweight CSS-animated ambient orbs fallback for mobile, low-end,
 * or reduced-motion devices in the category cards section (zero Three.js dependency).
 */
export function CategoryGridFallback({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none relative h-full w-full overflow-hidden",
        className
      )}
    >
      <div className="animate-float-slow absolute -left-10 top-6 h-44 w-44 rounded-full bg-[#00629B]/18 blur-3xl dark:bg-sky-500/20" />
      <div className="animate-float-delayed absolute left-1/3 top-1/2 h-40 w-40 -translate-y-1/2 rounded-full bg-amber-400/12 blur-3xl dark:bg-amber-400/14" />
      <div className="animate-float-delayed absolute -right-10 bottom-4 h-44 w-44 rounded-full bg-emerald-400/16 blur-3xl dark:bg-emerald-400/18" />
    </div>
  );
}
