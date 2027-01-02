"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Bookmark } from "lucide-react";
import { cn } from "@/lib/utils";
import { useBookmarks } from "@/components/public/bookmarks-provider";

interface BookmarkButtonProps {
  opportunityId: string;
  opportunityTitle?: string;
  variant?: "icon" | "button";
  className?: string;
  onChange?: (saved: boolean) => void;
}

export function BookmarkButton({
  opportunityId,
  opportunityTitle,
  variant = "icon",
  className,
  onChange,
}: BookmarkButtonProps) {
  const prefersReducedMotion = useReducedMotion();
  const { isBookmarked, toggleBookmark } = useBookmarks();
  const saved = isBookmarked(opportunityId);
  const [pulseKey, setPulseKey] = React.useState(0);
  const [busy, setBusy] = React.useState(false);

  const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (busy) return;
    setBusy(true);
    const nextSaved = await toggleBookmark(opportunityId, opportunityTitle);
    if (nextSaved && !prefersReducedMotion) {
      setPulseKey((k) => k + 1);
    }
    onChange?.(nextSaved);
    setBusy(false);
  };

  if (variant === "button") {
    return (
      <motion.button
        type="button"
        onClick={(e) => void handleClick(e)}
        disabled={busy}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
        aria-pressed={saved}
        aria-label={saved ? "Remove from saved opportunities" : "Save opportunity"}
        className={cn(
          "liquid-glass-panel inline-flex h-10 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold transition-all duration-200 cursor-pointer",
          saved
            ? "border-primary/45 bg-primary/12 text-primary shadow-[0_4px_16px_-4px_rgba(0,98,155,0.3)] dark:border-sky-400/45 dark:bg-sky-500/20 dark:text-sky-200"
            : "text-foreground/85 hover:border-primary/35 hover:text-primary",
          className
        )}
      >
        <motion.span
          key={`${saved}-${pulseKey}`}
          initial={prefersReducedMotion ? undefined : { scale: 0.72 }}
          animate={prefersReducedMotion ? undefined : { scale: saved ? [0.75, 1.28, 0.94, 1] : 1 }}
          transition={{ duration: 0.34, ease: "easeOut" }}
          className="inline-flex"
        >
          <Bookmark
            className={cn("h-4 w-4 transition-colors", saved && "fill-current")}
            aria-hidden="true"
          />
        </motion.span>
        <span>{saved ? "Saved" : "Save"}</span>
      </motion.button>
    );
  }

  return (
    <motion.button
      type="button"
      onClick={(e) => void handleClick(e)}
      disabled={busy}
      whileHover={prefersReducedMotion ? undefined : { scale: 1.08 }}
      whileTap={prefersReducedMotion ? undefined : { scale: 0.88 }}
      aria-pressed={saved}
      aria-label={saved ? "Remove bookmark" : "Save opportunity"}
      title={saved ? "Saved — click to remove" : "Save for later"}
      className={cn(
        "relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border backdrop-blur-md transition-all duration-200 cursor-pointer sm:h-8 sm:w-8",
        saved
          ? "border-primary/50 bg-primary/15 text-primary shadow-[0_4px_12px_-3px_rgba(0,98,155,0.35)] dark:border-sky-400/50 dark:bg-sky-500/25 dark:text-sky-200"
          : "border-white/75 bg-white/65 text-muted-foreground hover:border-primary/40 hover:text-primary dark:border-sky-300/20 dark:bg-[#0d1f38]/65",
        className
      )}
    >
      {/* Subtle save burst ring */}
      {pulseKey > 0 && !prefersReducedMotion && (
        <motion.span
          key={pulseKey}
          aria-hidden="true"
          initial={{ scale: 0.8, opacity: 0.7 }}
          animate={{ scale: 1.85, opacity: 0 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="pointer-events-none absolute inset-0 rounded-full border-2 border-primary dark:border-sky-300"
        />
      )}
      <motion.span
        key={`${saved}-${pulseKey}`}
        initial={prefersReducedMotion ? undefined : { scale: 0.75 }}
        animate={prefersReducedMotion ? undefined : { scale: saved ? [0.75, 1.32, 0.92, 1] : 1 }}
        transition={{ duration: 0.34, ease: "easeOut" }}
        className="inline-flex"
      >
        <Bookmark
          className={cn("h-4 w-4 transition-colors", saved && "fill-current")}
          aria-hidden="true"
        />
      </motion.span>
    </motion.button>
  );
}
