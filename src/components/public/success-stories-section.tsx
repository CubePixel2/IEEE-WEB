"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Award,
  Briefcase,
  Calendar,
  CheckCircle2,
  GraduationCap,
  Quote,
  Sparkles,
  Star,
  Trophy,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { SuccessStory } from "@/types/database";
import { Button } from "@/components/ui/button";

function getAchievementStyle(achievement: string) {
  const lower = achievement.toLowerCase();
  if (lower.includes("scholarship")) {
    return {
      icon: GraduationCap,
      topBar: "from-amber-400 via-yellow-400 to-orange-400",
      className:
        "border-amber-300/80 bg-amber-500/12 text-amber-800 dark:border-amber-400/35 dark:bg-amber-500/16 dark:text-amber-300",
    };
  }
  if (lower.includes("internship") || lower.includes("role") || lower.includes("job")) {
    return {
      icon: Briefcase,
      topBar: "from-rose-500 via-pink-400 to-orange-400",
      className:
        "border-rose-300/80 bg-rose-500/12 text-rose-800 dark:border-rose-400/35 dark:bg-rose-500/16 dark:text-rose-300",
    };
  }
  if (lower.includes("hackathon") || lower.includes("winner")) {
    return {
      icon: Trophy,
      topBar: "from-emerald-500 via-teal-400 to-cyan-400",
      className:
        "border-emerald-300/80 bg-emerald-500/12 text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/16 dark:text-emerald-300",
    };
  }
  if (lower.includes("event") || lower.includes("fest") || lower.includes("workshop")) {
    return {
      icon: Calendar,
      topBar: "from-violet-500 via-purple-400 to-fuchsia-400",
      className:
        "border-violet-300/80 bg-violet-500/12 text-violet-800 dark:border-violet-400/35 dark:bg-violet-500/16 dark:text-violet-300",
    };
  }
  return {
    icon: Award,
    topBar: "from-[#00629B] via-sky-400 to-cyan-300",
    className:
      "border-sky-300/80 bg-sky-500/12 text-[#00629B] dark:border-sky-400/35 dark:bg-sky-500/16 dark:text-sky-300",
  };
}

const AVATAR_GRADIENTS = [
  "from-[#00629B] to-sky-400",
  "from-emerald-600 to-teal-400",
  "from-violet-600 to-fuchsia-400",
  "from-amber-500 to-orange-400",
  "from-rose-600 to-pink-400",
  "from-cyan-600 to-blue-400",
];

export function SuccessStoryCard({
  story,
  index = 0,
}: {
  story: SuccessStory;
  index?: number;
}) {
  const prefersReducedMotion = useReducedMotion();
  const ach = getAchievementStyle(story.achievement);
  const AchIcon = ach.icon;
  const gradient = AVATAR_GRADIENTS[index % AVATAR_GRADIENTS.length];

  return (
    <motion.article
      whileHover={prefersReducedMotion ? undefined : { y: -5, scale: 1.012 }}
      transition={{ type: "spring", stiffness: 360, damping: 26 }}
      className="liquid-glass-card glow-border group relative flex h-full min-h-[228px] flex-col justify-between overflow-hidden rounded-3xl p-5 transition-shadow duration-300 hover:shadow-2xl hover:shadow-primary/15 sm:p-6"
    >
      {/* Colored top accent line */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r opacity-85 transition-opacity group-hover:opacity-100",
          ach.topBar
        )}
      />

      {/* Subtle decorative quote mark */}
      <Quote
        aria-hidden="true"
        className="pointer-events-none absolute right-5 top-5 h-11 w-11 text-primary/10 transition-transform duration-300 group-hover:scale-110 dark:text-sky-300/12"
      />

      <div className="relative space-y-4">
        <div className="flex flex-wrap items-center gap-2 pr-10">
          {story.achievement && (
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-xs",
                ach.className
              )}
            >
              <AchIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
              {story.achievement}
            </span>
          )}
          {story.is_featured && (
            <span
              aria-label="Featured story"
              className="inline-flex items-center gap-0.5 text-amber-500"
            >
              <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            </span>
          )}
        </div>

        <blockquote className="text-[14.5px] leading-relaxed text-foreground/90 sm:text-[15px]">
          &ldquo;{story.quote}&rdquo;
        </blockquote>
      </div>

      <footer className="relative mt-6 flex items-center gap-3 border-t border-border/70 pt-4">
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br font-display text-sm font-bold uppercase text-white shadow-md ring-2 ring-white/60 dark:ring-white/15",
            gradient
          )}
          aria-hidden="true"
        >
          {story.student_name.slice(0, 1)}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-sm font-bold text-foreground">
            {story.student_name}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {story.college}
          </p>
        </div>
        <CheckCircle2
          className="h-4 w-4 shrink-0 text-emerald-500/80"
          aria-label="Verified student story"
        />
      </footer>
    </motion.article>
  );
}

export function SuccessStoriesSection({
  stories,
  showHeader = true,
  showViewAll = true,
  eyebrow = "Success Stories · Kerala Community",
  title = "What Students Say",
  description = "Real outcomes from engineering students across Kerala who found scholarships, internships, grants, and flagship events through the hub.",
}: {
  stories: SuccessStory[];
  showHeader?: boolean;
  showViewAll?: boolean;
  eyebrow?: string;
  title?: string;
  description?: string;
}) {
  if (stories.length === 0) return null;

  const uniqueColleges = new Set(stories.map((s) => s.college.trim())).size;

  return (
    <section className="relative overflow-hidden py-12 sm:py-20">
      {/* Subtle atmospheric orbs so Liquid Glass cards refract depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-12 h-72 w-72 rounded-full bg-[#00629B]/14 blur-3xl dark:bg-sky-500/18"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 bottom-6 h-72 w-72 rounded-full bg-emerald-500/12 blur-3xl dark:bg-emerald-400/14"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {showHeader && (
          <div
            data-aos="fade-up"
            suppressHydrationWarning
            className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end"
          >
            <div className="max-w-2xl space-y-3">
              <span className="liquid-glass-pill inline-flex w-fit items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold text-primary">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {eyebrow}
              </span>
              <h2 className="font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                {title}
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                {description}
              </p>

              {/* Compact social proof bar */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs font-medium text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 text-foreground/85">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                  {stories.length} Featured Stories
                </span>
                <span aria-hidden="true" className="text-border">•</span>
                <span>{uniqueColleges}+ Kerala Campuses</span>
                <span aria-hidden="true" className="text-border">•</span>
                <span>Scholarships, Internships &amp; Events</span>
              </div>
            </div>

            {showViewAll && (
              <Button
                asChild
                variant="outline"
                className="liquid-glass-panel w-fit shrink-0 rounded-full px-5"
              >
                <Link href="/success-stories">
                  View all stories
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            )}
          </div>
        )}

        {/* Mobile: equal-height swipeable carousel on homepage, stacked grid on /success-stories */}
        <div
          className={cn(
            showHeader
              ? "no-scrollbar -mx-4 mt-9 grid grid-flow-col auto-cols-[minmax(275px,84vw)] items-stretch gap-4 overflow-x-auto snap-x snap-mandatory scroll-pl-4 px-4 py-2 sm:mx-0 sm:grid-flow-row sm:auto-cols-auto sm:overflow-visible sm:px-0 sm:py-0 sm:gap-6 md:grid-cols-2 lg:grid-cols-3"
              : "grid gap-5 sm:gap-6 md:grid-cols-2 lg:grid-cols-3"
          )}
        >
          {stories.map((story, idx) => (
            <div
              key={story.id}
              data-aos="fade-up"
              data-aos-delay={(idx % 3) * 80}
              suppressHydrationWarning
              className={cn(
                "flex h-full flex-col",
                showHeader && "mobile-carousel-visible snap-start"
              )}
            >
              <SuccessStoryCard story={story} index={idx} />
            </div>
          ))}
        </div>

        {showHeader && (
          <p className="mt-2 text-center text-[11px] font-medium text-muted-foreground sm:hidden">
            Swipe to read more stories →
          </p>
        )}
      </div>
    </section>
  );
}
