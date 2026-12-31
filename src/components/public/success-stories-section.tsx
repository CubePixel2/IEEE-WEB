"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Award,
  Briefcase,
  Calendar,
  GraduationCap,
  Quote,
  Sparkles,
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
      className:
        "border-amber-300/80 bg-amber-500/12 text-amber-800 dark:border-amber-400/35 dark:bg-amber-500/16 dark:text-amber-300",
    };
  }
  if (lower.includes("internship") || lower.includes("role") || lower.includes("job")) {
    return {
      icon: Briefcase,
      className:
        "border-rose-300/80 bg-rose-500/12 text-rose-800 dark:border-rose-400/35 dark:bg-rose-500/16 dark:text-rose-300",
    };
  }
  if (lower.includes("hackathon") || lower.includes("winner")) {
    return {
      icon: Trophy,
      className:
        "border-emerald-300/80 bg-emerald-500/12 text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/16 dark:text-emerald-300",
    };
  }
  if (lower.includes("event") || lower.includes("fest") || lower.includes("workshop")) {
    return {
      icon: Calendar,
      className:
        "border-violet-300/80 bg-violet-500/12 text-violet-800 dark:border-violet-400/35 dark:bg-violet-500/16 dark:text-violet-300",
    };
  }
  return {
    icon: Award,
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
      whileHover={prefersReducedMotion ? undefined : { y: -4, scale: 1.01 }}
      transition={{ type: "spring", stiffness: 360, damping: 26 }}
      className="liquid-glass-card glow-border relative flex h-full flex-col justify-between overflow-hidden rounded-2xl p-5 transition-shadow duration-300 hover:shadow-xl hover:shadow-primary/10 sm:p-6"
    >
      {/* Subtle decorative quote mark */}
      <Quote
        aria-hidden="true"
        className="pointer-events-none absolute right-4 top-4 h-10 w-10 text-primary/10 dark:text-sky-300/10"
      />

      <div className="relative space-y-4">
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

        <blockquote className="text-sm leading-relaxed text-foreground/90 sm:text-[15px]">
          &ldquo;{story.quote}&rdquo;
        </blockquote>
      </div>

      <footer className="relative mt-5 flex items-center gap-3 border-t border-border/70 pt-4">
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br font-display text-sm font-bold uppercase text-white shadow-sm",
            gradient
          )}
          aria-hidden="true"
        >
          {story.student_name.slice(0, 1)}
        </div>
        <div className="min-w-0">
          <p className="truncate font-display text-sm font-bold text-foreground">
            {story.student_name}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {story.college}
          </p>
        </div>
      </footer>
    </motion.article>
  );
}

export function SuccessStoriesSection({
  stories,
  showHeader = true,
  showViewAll = true,
  eyebrow = "Student Voices",
  title = "What Students Say",
  description = "Real milestones from engineering students across Kerala who discovered scholarships, internships, grants, and events through the hub.",
}: {
  stories: SuccessStory[];
  showHeader?: boolean;
  showViewAll?: boolean;
  eyebrow?: string;
  title?: string;
  description?: string;
}) {
  if (stories.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-11 sm:px-6 sm:py-16 lg:px-8">
      {showHeader && (
        <div
          data-aos="fade-up"
          suppressHydrationWarning
          className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
        >
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {eyebrow}
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {title}
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
              {description}
            </p>
          </div>

          {showViewAll && (
            <Button asChild variant="outline" size="sm" className="w-fit">
              <Link href="/success-stories">
                View all stories
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          )}
        </div>
      )}

      <div className={cn("grid gap-5 md:grid-cols-2 lg:grid-cols-3", showHeader && "mt-8")}>
        {stories.map((story, idx) => (
          <div
            key={story.id}
            data-aos="fade-up"
            data-aos-delay={(idx % 3) * 80}
            suppressHydrationWarning
            className="h-full"
          >
            <SuccessStoryCard story={story} index={idx} />
          </div>
        ))}
      </div>
    </section>
  );
}
