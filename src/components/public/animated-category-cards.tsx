"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { CATEGORY_STYLE_MAP, type Category } from "@/types/database";
import { CategoryIcon } from "@/components/category-icon";
import { Badge } from "@/components/ui/badge";
import { TiltCard3D } from "@/components/motion/motion-primitives";

const CategoryGridScene = dynamic(
  () => import("@/components/three/category-grid-scene"),
  { ssr: false }
);

export interface CategoryWithCount extends Category {
  count: number;
}

const GLARE_MAP: Record<string, string> = {
  "ieee-pes-updates": "rgba(56, 189, 248, 0.22)",
  "emerging-tech-news": "rgba(20, 184, 166, 0.22)",
  scholarships: "rgba(245, 158, 11, 0.22)",
  "tech-events-fests-workshops": "rgba(139, 92, 246, 0.22)",
  "jobs-internships": "rgba(244, 63, 94, 0.22)",
};

const BORDER_GLOW_MAP: Record<string, string> = {
  "ieee-pes-updates": "hover:border-sky-400/60 hover:shadow-sky-500/10",
  "emerging-tech-news": "hover:border-teal-400/60 hover:shadow-teal-500/10",
  scholarships: "hover:border-amber-400/60 hover:shadow-amber-500/10",
  "tech-events-fests-workshops": "hover:border-violet-400/60 hover:shadow-violet-500/10",
  "jobs-internships": "hover:border-rose-400/60 hover:shadow-rose-500/10",
};

const TOP_BAR_MAP: Record<string, string> = {
  "ieee-pes-updates": "from-[#00629B] to-sky-400",
  "emerging-tech-news": "from-teal-600 to-emerald-400",
  scholarships: "from-amber-500 to-yellow-400",
  "tech-events-fests-workshops": "from-violet-600 to-fuchsia-400",
  "jobs-internships": "from-rose-600 to-orange-400",
};

export function AnimatedCategoryCards({
  categories,
}: {
  categories: CategoryWithCount[];
}) {
  return (
    <div className="relative mt-8">
      {/* Desktop: shared lazy-loaded interactive 3D WebGL backdrop (unchanged) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-6 -inset-y-10 hidden opacity-90 lg:block"
      >
        <CategoryGridScene className="h-full w-full" />
      </div>

      {/* Mobile-only: lightweight animated ambient glow orbs behind carousel */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-0 overflow-hidden lg:hidden"
      >
        <div className="animate-float-slow absolute -left-10 top-6 h-40 w-40 rounded-full bg-[#00629B]/20 blur-3xl dark:bg-sky-500/20" />
        <div className="animate-float-delayed absolute -right-10 bottom-4 h-44 w-44 rounded-full bg-emerald-400/18 blur-3xl dark:bg-emerald-400/18" />
      </div>

      <div
        className={cn(
          "no-scrollbar relative z-10 -mx-4 grid grid-flow-col auto-cols-[minmax(250px,78vw)] items-stretch gap-3.5 overflow-x-auto snap-x snap-mandatory scroll-pl-4 px-4 py-2 sm:mx-0 sm:grid-flow-row sm:auto-cols-auto sm:gap-5 sm:overflow-visible sm:px-0 sm:py-0 sm:grid-cols-2 lg:grid-cols-3",
          categories.length >= 5 ? "xl:grid-cols-5" : "lg:grid-cols-4"
        )}
      >
        {categories.map((cat, idx) => {
          const style =
            CATEGORY_STYLE_MAP[cat.slug] ?? CATEGORY_STYLE_MAP["ieee-pes-updates"];
          const glareColor = GLARE_MAP[cat.slug] ?? "rgba(56, 189, 248, 0.2)";
          const borderGlow =
            BORDER_GLOW_MAP[cat.slug] ?? "hover:border-primary/50 hover:shadow-primary/10";
          const topBar = TOP_BAR_MAP[cat.slug] ?? "from-[#00629B] to-sky-400";

          return (
            <div
              key={cat.id}
              data-aos="zoom-in-up"
              data-aos-delay={Math.min(idx * 80, 400)}
              suppressHydrationWarning
              className="mobile-carousel-visible flex h-full snap-start flex-col"
            >
              <TiltCard3D
                maxTilt={9}
                glareColor={glareColor}
                className="h-full rounded-2xl"
              >
                <Link
                  href={`/category/${cat.slug}`}
                  className={cn(
                    "liquid-glass-card glow-border group relative flex h-full min-h-[236px] flex-col justify-between overflow-hidden rounded-2xl p-4 sm:min-h-[250px] sm:p-5 transition-all duration-300",
                    "hover:shadow-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                    borderGlow
                  )}
                >
                {/* Animated top accent gradient bar */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute inset-x-0 top-0 h-[3px] origin-left scale-x-0 bg-gradient-to-r transition-transform duration-300 ease-out group-hover:scale-x-100",
                    topBar
                  )}
                />

                {/* Floating mini geometric orbital ring */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 80 80"
                  fill="none"
                  className={cn(
                    "pointer-events-none absolute -right-5 -top-5 h-24 w-24 opacity-[0.14] transition-transform duration-700 ease-out group-hover:rotate-45 group-hover:opacity-30",
                    style.accent
                  )}
                >
                  <circle
                    cx="40"
                    cy="40"
                    r="28"
                    stroke="currentColor"
                    strokeWidth="1.25"
                    strokeDasharray="6 6"
                  />
                  <circle
                    cx="40"
                    cy="40"
                    r="18"
                    stroke="currentColor"
                    strokeWidth="1"
                    opacity="0.7"
                  />
                  <circle cx="40" cy="12" r="2.5" fill="currentColor" />
                </svg>

                <div className="relative">
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={cn(
                        "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-transform duration-300 group-hover:scale-105",
                        style.badgeBg,
                        style.accent,
                        style.ring
                      )}
                    >
                      <CategoryIcon name={cat.icon} className="h-5 w-5" />
                    </div>
                    <Badge
                      variant="secondary"
                      className="shrink-0 text-[11px] font-semibold tabular-nums"
                    >
                      {cat.count} {cat.count === 1 ? "item" : "items"}
                    </Badge>
                  </div>

                  <h3 className="mt-4 font-display text-base font-bold leading-snug tracking-tight text-foreground transition-colors group-hover:text-primary sm:text-[17px]">
                    {cat.name}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground line-clamp-3 sm:text-[13px]">
                    {cat.description}
                  </p>
                </div>

                <div className="relative mt-5 inline-flex items-center gap-1 text-xs font-semibold text-primary sm:text-sm">
                  Explore track
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1.5 sm:h-4 sm:w-4"
                    aria-hidden="true"
                  />
                </div>
              </Link>
              </TiltCard3D>
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-center text-[11px] font-medium text-muted-foreground sm:hidden">
        Swipe to explore all {categories.length} tracks →
      </p>
    </div>
  );
}
