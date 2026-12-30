"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Sparkles,
  Mail,
  CheckCircle2,
  Clock,
  Star,
  MapPin,
  Layers,
} from "lucide-react";
import { cn, daysUntil } from "@/lib/utils";
import { CATEGORY_STYLE_MAP, type Opportunity } from "@/types/database";
import { CategoryIcon } from "@/components/category-icon";
import { Button } from "@/components/ui/button";
import { AnimatedCounter } from "@/components/motion/motion-primitives";
import { Adaptive3D } from "@/components/three/Adaptive3D";
import {
  HeroSceneFallback,
  HeroSceneSkeleton,
} from "@/components/three/hero-scene-fallback";

const loadHeroScene = () => import("@/components/three/hero-scene");

export interface AnimatedHeroProps {
  featured: Opportunity[];
  stats: {
    publishedCount: number;
    categoriesCount: number;
    verifiedItems: number;
  };
}

const HERO_EASE = [0.22, 1, 0.36, 1] as const;

export function AnimatedHero({ featured, stats }: AnimatedHeroProps) {
  const prefersReducedMotion = useReducedMotion();
  const sectionRef = React.useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });
  const orbParallaxY = useTransform(scrollYProgress, [0, 1], [0, 70]);
  const cardParallaxY = useTransform(scrollYProgress, [0, 1], [0, -24]);
  const heroStack = featured.slice(0, 3);

  const reveal = (delay: number, y = 20) =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, y },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.55, delay, ease: HERO_EASE },
        };

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden border-b border-border bg-ieee-grid"
    >
      {/* Radial atmosphere fades */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-background/35 via-background/68 to-background"
      />
      <motion.div
        aria-hidden="true"
        style={prefersReducedMotion ? undefined : { y: orbParallaxY }}
        className="pointer-events-none absolute -top-28 right-[-4rem] h-[30rem] w-[30rem] rounded-full bg-[#00629B]/16 blur-3xl dark:bg-sky-500/18"
      />
      <motion.div
        aria-hidden="true"
        style={prefersReducedMotion ? undefined : { y: orbParallaxY }}
        className="pointer-events-none absolute -bottom-16 left-[-3rem] h-80 w-80 rounded-full bg-emerald-500/12 blur-3xl dark:bg-emerald-400/12"
      />

      {/* Adaptive 3D background: full WebGL on capable desktops, lightweight CSS 3D crystal on mobile/low-end */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-12 h-[28rem] w-full opacity-50 sm:top-8 sm:h-[34rem] sm:opacity-65 lg:inset-0 lg:h-full lg:opacity-95"
      >
        <div className="h-full w-full lg:pl-[26%]">
          <Adaptive3D
            loader={loadHeroScene}
            componentProps={{ className: "h-full w-full" }}
            fallback={<HeroSceneFallback className="h-full w-full" />}
            skeleton={<HeroSceneSkeleton className="h-full w-full" />}
            className="h-full w-full"
          />
        </div>
        {/* Soft mobile readability scrim so hero text stays crisp over the 3D core */}
        <div className="absolute inset-0 bg-gradient-to-b from-background/10 via-background/45 to-background lg:hidden" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 pt-24 pb-10 sm:px-6 sm:pt-28 sm:pb-14 lg:px-8 lg:pt-28 lg:pb-16">
        <div className="grid items-center gap-8 sm:gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Copy */}
          <div className="space-y-5 sm:space-y-7 lg:col-span-7">
            <motion.div {...reveal(0, 12)}>
              <div className="inline-flex max-w-full animate-float-slow items-center gap-2 rounded-full liquid-glass px-3 py-1.5 text-[11px] font-semibold text-primary sm:px-3.5 sm:text-xs">
                <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">Built for Kerala&apos;s IEEE &amp; Engineering Students</span>
              </div>
            </motion.div>

            <motion.h1
              {...reveal(0.08, 22)}
              className="font-display text-[2rem] font-extrabold leading-[1.12] tracking-tight text-foreground sm:text-5xl lg:text-[3.4rem] lg:leading-[1.07]"
            >
              Every verified{" "}
              <span className="bg-gradient-to-r from-[#00629B] via-sky-500 to-emerald-500 bg-clip-text text-transparent dark:from-sky-300 dark:via-cyan-400 dark:to-emerald-400">
                IEEE &amp; tech opportunity
              </span>{" "}
              in Kerala, in one place.
            </motion.h1>

            <motion.p
              {...reveal(0.16, 18)}
              className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg"
            >
              Stop chasing scattered WhatsApp forwards and missed deadlines. Discover
              human-verified IEEE &amp; PES updates, emerging tech briefs, scholarships,
              internships, and campus fests—curated weekly for students across Kerala.
            </motion.p>

            {/* Primary CTAs */}
            <motion.div
              {...reveal(0.24, 16)}
              className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center"
            >
              <Button
                asChild
                size="lg"
                className="group h-11 w-full bg-[#00629B] text-white shadow-md shadow-[#00629B]/20 hover:bg-[#004f7c] sm:w-auto dark:bg-sky-500 dark:text-[#051324] dark:shadow-sky-500/20 dark:hover:bg-sky-400"
              >
                <Link href="/opportunities">
                  Browse Opportunities
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="liquid-glass-panel h-11 w-full hover:bg-white/90 sm:w-auto dark:hover:bg-sky-950/70"
              >
                <Link href="#newsletter">
                  <Mail className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  Weekly Digest
                </Link>
              </Button>
            </motion.div>

            {/* Animated Stats Bar */}
            <motion.div
              {...reveal(0.32, 16)}
              className="grid grid-cols-2 gap-4 border-t border-border/80 pt-5 sm:flex sm:flex-wrap sm:items-center sm:gap-6 sm:pt-6"
            >
              <div>
                <p className="font-display text-2xl font-bold text-foreground sm:text-3xl">
                  <AnimatedCounter value={stats.publishedCount} />
                </p>
                <p className="text-xs font-medium text-muted-foreground">
                  Verified Opportunities
                </p>
              </div>
              <div className="hidden h-9 w-px bg-border sm:block" aria-hidden="true" />
              <div>
                <p className="font-display text-2xl font-bold text-foreground sm:text-3xl">
                  <AnimatedCounter value={stats.categoriesCount} />
                </p>
                <p className="text-xs font-medium text-muted-foreground">
                  Core Student Tracks
                </p>
              </div>
              <div className="hidden h-9 w-px bg-border sm:block" aria-hidden="true" />
              <div className="col-span-2 flex items-center gap-2.5 rounded-xl border border-emerald-300/60 bg-emerald-50/75 px-3.5 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] backdrop-blur-md sm:col-span-1 sm:py-2 dark:border-emerald-400/25 dark:bg-emerald-950/50 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
                <CheckCircle2
                  className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
                <div className="leading-tight">
                  <p className="text-xs font-semibold text-emerald-900 dark:text-emerald-200">
                    Human-Verified Pipeline
                  </p>
                  <p className="text-[11px] text-emerald-700/90 dark:text-emerald-300/80">
                    AI-assisted · Editor reviewed
                  </p>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Right Column: Glassmorphism Spotlight Highlights */}
          <div className="relative lg:col-span-5">
            <motion.div
              {...reveal(0.22, 26)}
              style={prefersReducedMotion ? undefined : { y: cardParallaxY }}
              className="liquid-glass-card glow-border relative overflow-hidden rounded-3xl p-4 sm:p-5"
            >
              {/* Subtle top electric accent line */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#00629B] via-sky-400 to-emerald-400 opacity-85"
              />

              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <Star
                    className="h-3.5 w-3.5 fill-amber-500 text-amber-500"
                    aria-hidden="true"
                  />
                  Spotlight Highlights
                </div>
                <Link
                  href="/opportunities"
                  className="inline-flex items-center gap-0.5 text-xs font-semibold text-primary hover:underline"
                >
                  View all
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              </div>

              {heroStack.length > 0 ? (
                <div className="space-y-3">
                  {heroStack.map((item, idx) => {
                    const catStyle =
                      (item.categories?.slug && CATEGORY_STYLE_MAP[item.categories.slug]) ||
                      CATEGORY_STYLE_MAP["ieee-pes-updates"];
                    const dLeft = daysUntil(item.deadline);
                    return (
                      <motion.div
                        key={item.id}
                        initial={prefersReducedMotion ? undefined : { opacity: 0, x: 16 }}
                        animate={prefersReducedMotion ? undefined : { opacity: 1, x: 0 }}
                        transition={{
                          duration: 0.45,
                          delay: 0.3 + idx * 0.09,
                          ease: HERO_EASE,
                        }}
                        whileHover={
                          prefersReducedMotion ? undefined : { y: -2, scale: 1.01 }
                        }
                      >
                        <Link
                          href={`/opportunities/${item.slug}`}
                          className={cn(
                            "group block rounded-2xl border border-white/70 bg-white/65 p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/45 hover:bg-white/88 hover:shadow-md hover:shadow-primary/10 sm:p-4 dark:border-sky-300/18 dark:bg-[#0d1f38]/58 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] dark:hover:border-sky-300/40 dark:hover:bg-[#112948]/75",
                            idx === 0 && "border-primary/35 bg-white/80 dark:border-sky-300/30 dark:bg-[#0f2542]/70"
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium",
                                catStyle.badgeBg,
                                catStyle.badgeText,
                                catStyle.ring
                              )}
                            >
                              <CategoryIcon name={item.categories?.icon} className="h-3 w-3" />
                              {catStyle.shortLabel}
                            </span>
                            {dLeft !== null && dLeft >= 0 && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                                <Clock className="h-3 w-3" aria-hidden="true" />
                                {dLeft === 0 ? "Today" : `${dLeft}d left`}
                              </span>
                            )}
                          </div>
                          <h2 className="mt-2 font-display text-sm font-semibold leading-snug text-foreground transition-colors group-hover:text-primary line-clamp-2">
                            {item.title}
                          </h2>
                          <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
                            <span className="inline-flex items-center gap-1 truncate">
                              <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                              {item.location || item.organizer || "Kerala"}
                            </span>
                            <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-primary transition-transform group-hover:translate-x-0.5">
                              Open
                              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                            </span>
                          </div>
                        </Link>
                      </motion.div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-border bg-muted/35 p-8 text-center">
                  <Layers
                    className="mx-auto h-8 w-8 text-muted-foreground/60"
                    aria-hidden="true"
                  />
                  <p className="mt-3 text-sm font-medium text-foreground">
                    Fresh highlights arriving soon
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Our student editors are reviewing new IEEE Kerala opportunities.
                  </p>
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
