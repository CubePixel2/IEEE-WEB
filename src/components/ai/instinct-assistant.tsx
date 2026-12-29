"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, X, Maximize2, MessageSquareText } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DEFAULT_INSTINCT_SETTINGS,
  ROLE_ASSISTANT_PRESETS,
  type AssistantRoleScope,
  type InstinctSettings,
} from "@/lib/instinct/config";
import { InstinctAgent } from "@/components/ai/instinct-agent-adapter";
import { Button } from "@/components/ui/button";

export interface InstinctAssistantProps {
  variant?: "floating" | "inline" | "panel";
  roleScope?: AssistantRoleScope;
  settings?: InstinctSettings;
  agentOverride?: string;
  welcomeTitleOverride?: string;
  startersOverride?: string[];
  className?: string;
}

export function InstinctAssistant({
  variant = "inline",
  roleScope = "public",
  settings = DEFAULT_INSTINCT_SETTINGS,
  agentOverride,
  welcomeTitleOverride,
  startersOverride,
  className,
}: InstinctAssistantProps) {
  const [open, setOpen] = React.useState(false);
  const pathname = usePathname();
  const hasBottomTabBar =
    !pathname.startsWith("/admin") &&
    !pathname.startsWith("/dev") &&
    !pathname.startsWith("/portal") &&
    !pathname.startsWith("/login") &&
    !pathname.startsWith("/signup");

  const preset = ROLE_ASSISTANT_PRESETS[roleScope] ?? ROLE_ASSISTANT_PRESETS.public;
  const resolvedAgent =
    agentOverride || settings.roleAgents[roleScope] || settings.defaultAgent || "default";
  const resolvedKey = settings.publishableKey || DEFAULT_INSTINCT_SETTINGS.publishableKey;
  const welcomeTitle = welcomeTitleOverride || preset.welcomeTitle || settings.welcomeTitle;
  const starters = startersOverride || preset.starters;

  if (!settings.enabled) {
    if (variant === "floating") return null;
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center">
        <Sparkles className="mx-auto h-8 w-8 text-muted-foreground/50" />
        <p className="mt-3 font-display text-base font-semibold text-foreground">
          AI Assistant is currently paused
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          An Administrator or Developer can re-enable it in AI Settings.
        </p>
      </div>
    );
  }

  if (variant === "inline") {
    return (
      <InstinctAgent
        publishableKey={resolvedKey}
        agent={resolvedAgent}
        placeholder={preset.placeholder}
        welcome={{ title: welcomeTitle, starters }}
        className={cn("h-[620px] shadow-md", className)}
      />
    );
  }

  if (variant === "panel") {
    return (
      <InstinctAgent
        publishableKey={resolvedKey}
        agent={resolvedAgent}
        placeholder={preset.placeholder}
        welcome={{ title: welcomeTitle, starters }}
        compact
        className={cn("h-[480px] shadow-sm", className)}
      />
    );
  }

  // Floating widget: on mobile/tablet pages that already show the Liquid Glass bottom tab bar
  // (which includes the AI Bot tab), hide the floating circle to keep cards unobstructed.
  // Desktop (xl+) and admin/dev/auth pages keep the floating button unchanged.
  return (
    <div
      className={cn(
        "fixed right-[max(1rem,env(safe-area-inset-right))] z-50 flex-col items-end gap-3 sm:right-5",
        hasBottomTabBar
          ? "hidden xl:bottom-5 xl:flex"
          : "bottom-[max(1rem,env(safe-area-inset-bottom))] flex sm:bottom-5",
        className
      )}
    >
      <AnimatePresence>
        {open && (
          <motion.div
            key="instinct-drawer"
            initial={{ opacity: 0, y: 18, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            role="dialog"
            aria-label="IEEE CHAT BOT"
            className="w-[calc(100vw-2rem)] max-w-[24.5rem] overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-[#00629B] to-sky-600 px-4 py-3 text-white dark:from-sky-600 dark:to-cyan-600">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/20 backdrop-blur-xs">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-bold leading-none">
                    IEEE CHAT BOT
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-white/85 leading-none">
                    IEEE Kerala Hub
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <Link
                  href="/ai-assistant"
                  onClick={() => setOpen(false)}
                  aria-label="Open full-page AI assistant"
                  title="Open full page"
                  className="rounded-lg p-1.5 text-white/85 transition-colors hover:bg-white/20 hover:text-white"
                >
                  <Maximize2 className="h-4 w-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close AI assistant"
                  className="rounded-lg p-1.5 text-white/85 transition-colors hover:bg-white/20 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <InstinctAgent
              publishableKey={resolvedKey}
              agent={resolvedAgent}
              placeholder={preset.placeholder}
              welcome={{ title: welcomeTitle, starters }}
              compact
              className="h-[min(460px,calc(100dvh-10rem))] rounded-none border-0"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Animated Floating Trigger Button */}
      <motion.div
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="relative"
      >
        {!open && (
          <motion.span
            aria-hidden="true"
            animate={{ scale: [1, 1.28, 1], opacity: [0.45, 0, 0.45] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
            className="pointer-events-none absolute inset-0 rounded-full bg-[#00629B] dark:bg-sky-400"
          />
        )}
        <Button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={open ? "Close IEEE CHAT BOT" : "Open IEEE CHAT BOT"}
          className="relative h-12 w-12 gap-2 rounded-full bg-gradient-to-r from-[#00629B] to-sky-600 p-0 text-white shadow-xl hover:opacity-95 sm:h-14 sm:w-auto sm:px-5 dark:from-sky-500 dark:to-cyan-500 dark:text-slate-950"
        >
          {open ? (
            <X className="h-5 w-5" />
          ) : (
            <>
              <MessageSquareText className="h-5 w-5" />
              <span className="font-display text-sm font-semibold hidden sm:inline">
                Ask AI
              </span>
            </>
          )}
        </Button>
      </motion.div>
    </div>
  );
}
