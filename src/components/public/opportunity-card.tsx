"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Calendar, Clock, MapPin, Building2, Star, ArrowUpRight } from "lucide-react";
import { cn, formatDate, daysUntil } from "@/lib/utils";
import { CATEGORY_STYLE_MAP, type Opportunity } from "@/types/database";
import { CategoryIcon } from "@/components/category-icon";
import { BookmarkButton } from "@/components/public/bookmark-button";
import { Badge } from "@/components/ui/badge";

interface OpportunityCardProps {
  opportunity: Opportunity;
  className?: string;
  onBookmarkChange?: (opportunityId: string, saved: boolean) => void;
}

function getDeadlineBadge(deadline: string | null) {
  if (!deadline) return null;
  const days = daysUntil(deadline);
  if (days === null) return null;

  if (days < 0) {
    return {
      label: "Closed",
      className:
        "border-border bg-muted text-muted-foreground",
    };
  }
  if (days === 0) {
    return {
      label: "Closes today",
      className:
        "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-300",
    };
  }
  if (days <= 7) {
    return {
      label: days === 1 ? "Closing soon · 1d left" : `Closing soon · ${days}d left`,
      className:
        "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300",
    };
  }
  if (days <= 30) {
    return {
      label: `${days}d left`,
      className:
        "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300",
    };
  }
  return {
    label: `Due ${formatDate(deadline)}`,
    className:
      "border-border bg-secondary/70 text-secondary-foreground",
  };
}

export function OpportunityCard({ opportunity, className, onBookmarkChange }: OpportunityCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const cat = opportunity.categories;
  const catStyle = (cat?.slug && CATEGORY_STYLE_MAP[cat.slug]) || {
    badgeBg: "bg-sky-100 dark:bg-sky-950/70",
    badgeText: "text-sky-800 dark:text-sky-300",
    ring: "border-sky-200 dark:border-sky-800/60",
    accent: "text-[#00629B] dark:text-sky-400",
    shortLabel: cat?.name ?? "Opportunity",
  };

  const deadlineBadge = getDeadlineBadge(opportunity.deadline);
  const visibleTags = (opportunity.tags ?? []).slice(0, 3);

  return (
    <motion.div
      className={cn("h-full", className)}
      whileHover={prefersReducedMotion ? undefined : { y: -5, scale: 1.012 }}
      whileTap={prefersReducedMotion ? undefined : { scale: 0.99 }}
      transition={{ type: "spring", stiffness: 360, damping: 26, mass: 0.7 }}
    >
      <Link
        href={`/opportunities/${opportunity.slug}`}
        className={cn(
          "liquid-glass-card glow-border group relative flex h-full flex-col rounded-2xl p-4 transition-[border-color,box-shadow,transform] duration-300 sm:p-5",
          "hover:border-primary/40 hover:shadow-xl hover:shadow-primary/15",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        )}
      >
      {/* Top badges row */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
              catStyle.badgeBg,
              catStyle.badgeText,
              catStyle.ring
            )}
          >
            <CategoryIcon name={cat?.icon} className="h-3.5 w-3.5" />
            {catStyle.shortLabel}
          </span>

          {opportunity.is_featured && (
            <Badge
              variant="outline"
              className="border-amber-300/80 bg-amber-50/80 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-300"
            >
              <Star className="h-3 w-3 fill-amber-500 text-amber-500" aria-hidden="true" />
              Featured
            </Badge>
          )}
          {deadlineBadge && (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap",
                deadlineBadge.className
              )}
            >
              <Clock className="h-3 w-3" aria-hidden="true" />
              {deadlineBadge.label}
            </span>
          )}
        </div>

        <BookmarkButton
          opportunityId={opportunity.id}
          opportunityTitle={opportunity.title}
          variant="icon"
          onChange={
            onBookmarkChange ? (saved) => onBookmarkChange(opportunity.id, saved) : undefined
          }
        />
      </div>

      {/* Title & Summary */}
      <div className="mt-4 flex-1">
        <h3 className="font-display text-base font-semibold leading-snug tracking-tight text-foreground transition-colors group-hover:text-primary line-clamp-2 sm:text-lg">
          {opportunity.title}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground line-clamp-2">
          {opportunity.summary}
        </p>
      </div>

      {/* Metadata */}
      <div className="mt-4 space-y-1.5 text-xs text-muted-foreground">
        {opportunity.organizer && (
          <div className="flex items-center gap-1.5 truncate">
            <Building2 className="h-3.5 w-3.5 shrink-0 text-primary/70" aria-hidden="true" />
            <span className="truncate">{opportunity.organizer}</span>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {opportunity.location && (
            <span className="inline-flex items-center gap-1 truncate max-w-[14rem]">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-primary/70" aria-hidden="true" />
              <span className="truncate">{opportunity.location}</span>
            </span>
          )}
          {opportunity.event_date && (
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-primary/70" aria-hidden="true" />
              {formatDate(opportunity.event_date)}
            </span>
          )}
        </div>
      </div>

      {/* Tags & Footer CTA */}
      <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/70 pt-3.5 sm:gap-3">
        <div className="flex min-w-0 flex-nowrap items-center gap-1.5 overflow-hidden sm:flex-wrap">
          {visibleTags.length > 0 ? (
            visibleTags.map((tag, idx) => (
              <span
                key={tag}
                className={cn(
                  "truncate rounded-md border border-border/60 bg-white/55 px-2 py-0.5 text-[11px] font-medium text-muted-foreground backdrop-blur-xs dark:bg-sky-950/40 dark:border-sky-400/15",
                  idx >= 2 && "hidden sm:inline-flex"
                )}
              >
                #{tag}
              </span>
            ))
          ) : (
            <span className="text-[11px] text-muted-foreground/80">
              {opportunity.published_at ? formatDate(opportunity.published_at) : "Verified"}
            </span>
          )}
        </div>

        <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold text-primary transition-transform group-hover:translate-x-0.5">
          Details
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </div>
      </Link>
    </motion.div>
  );
}
