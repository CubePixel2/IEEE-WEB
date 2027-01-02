"use client";

import * as React from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { motion, useReducedMotion } from "framer-motion";
import { Check, Link2, Share2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  );
}

function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5C4.14 3.5 3.25 4.39 3.25 5.5C3.25 6.6 4.14 7.5 5.25 7.5C6.35 7.5 7.25 6.6 7.25 5.5C7.25 4.39 6.35 3.5 5.25 3.5ZM20.44 13.02C20.44 9.88 18.76 8.22 16.06 8.22C14.24 8.22 13.28 9.21 12.82 9.95V8.5H9.45C9.49 9.48 9.45 19.5 9.45 19.5H12.82V13.36C12.82 13.02 12.85 12.69 12.95 12.45C13.22 11.78 13.84 11.09 14.88 11.09C16.24 11.09 17.06 12.12 17.06 13.63V19.5H20.44V13.02Z" />
    </svg>
  );
}

function buildOpportunityUrl(slug: string): string {
  if (typeof window !== "undefined") {
    return `${window.location.origin}/opportunities/${slug}`;
  }
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? "";
  return `${siteUrl}/opportunities/${slug}`;
}

function buildShareText(title: string, url: string): string {
  return `${title}\n${url}`;
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const input = document.createElement("textarea");
    input.value = text;
    input.setAttribute("readonly", "");
    input.style.position = "fixed";
    input.style.opacity = "0";
    document.body.appendChild(input);
    input.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(input);
    return ok;
  } catch {
    return false;
  }
}

function isNativeSharePreferred(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return false;
  }
  if (typeof navigator.share !== "function") {
    return false;
  }
  const isCompact = window.matchMedia("(max-width: 1023px)").matches;
  const isTouch = window.matchMedia("(pointer: coarse)").matches;
  return isCompact || isTouch;
}

export interface ShareButtonProps {
  title: string;
  slug: string;
  variant?: "icon" | "button";
  className?: string;
}

/**
 * Liquid Glass share control for opportunity cards and detail pages.
 * Prefers the native mobile share sheet (`navigator.share`) on touch/mobile
 * devices and falls back to a frosted menu with WhatsApp, LinkedIn, and Copy Link.
 */
export function ShareButton({
  title,
  slug,
  variant = "icon",
  className,
}: ShareButtonProps) {
  const prefersReducedMotion = useReducedMotion();
  const [open, setOpen] = React.useState(false);
  const [copied, setCopied] = React.useState(false);

  const shareUrl = React.useMemo(() => buildOpportunityUrl(slug), [slug]);
  const shareMessage = React.useMemo(
    () => buildShareText(title, shareUrl),
    [title, shareUrl]
  );

  const stopLinkNavigation = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  const handleCopy = async (e?: Event | React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const url = buildOpportunityUrl(slug);
    const ok = await copyTextToClipboard(url);
    if (ok) {
      setCopied(true);
      toast.success(`Link copied for "${title}"`);
      window.setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error("Could not copy link. Please copy it manually.");
    }
    setOpen(false);
  };

  const handleExternalShare = (
    platform: "whatsapp" | "linkedin",
    e: React.MouseEvent
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const url = buildOpportunityUrl(slug);
    const href =
      platform === "whatsapp"
        ? `https://wa.me/?text=${encodeURIComponent(buildShareText(title, url))}`
        : `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
    window.open(href, "_blank", "noopener,noreferrer");
    setOpen(false);
  };

  const handleTriggerPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    // Always prevent bubbling to parent OpportunityCard Link.
    e.stopPropagation();
    // On mobile/touch with native share sheet, block Radix's pointer-down open
    // so the dropdown never flashes behind the OS share sheet.
    if (isNativeSharePreferred()) {
      e.preventDefault();
    }
  };

  const handleTriggerClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    // Prevent parent card Link navigation on both desktop and mobile.
    e.preventDefault();
    e.stopPropagation();
    if (isNativeSharePreferred()) {
      const url = buildOpportunityUrl(slug);
      try {
        await navigator.share({
          title,
          text: `${title} — IEEE Kerala Hub`,
          url,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        // Fallback to dropdown menu if native share fails unexpectedly.
        setOpen(true);
        return;
      }
    }
    // On desktop, Radix DropdownMenu.Trigger already toggled open on pointerDown;
    // do NOT call setOpen((prev) => !prev) here or it immediately closes the menu.
  };

  const triggerContent =
    variant === "button" ? (
      <>
        {copied ? (
          <Check
            className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
            aria-hidden="true"
          />
        ) : (
          <Share2 className="h-4 w-4" aria-hidden="true" />
        )}
        <span>{copied ? "Copied!" : "Share"}</span>
      </>
    ) : copied ? (
      <Check
        className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
        aria-hidden="true"
      />
    ) : (
      <Share2 className="h-4 w-4" aria-hidden="true" />
    );

  return (
    <DropdownMenu.Root modal={false} open={open} onOpenChange={setOpen}>
      <DropdownMenu.Trigger asChild>
        <motion.button
          type="button"
          onPointerDown={handleTriggerPointerDown}
          onClick={(e) => void handleTriggerClick(e)}
          whileHover={prefersReducedMotion ? undefined : { scale: variant === "icon" ? 1.08 : 1.02 }}
          whileTap={prefersReducedMotion ? undefined : { scale: 0.9 }}
          aria-label={`Share ${title}`}
          title="Share opportunity"
          className={cn(
            variant === "button"
              ? "liquid-glass-panel inline-flex h-10 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold text-foreground/85 transition-all duration-200 hover:border-primary/35 hover:text-primary cursor-pointer"
              : "relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/75 bg-white/65 text-muted-foreground backdrop-blur-md transition-all duration-200 hover:border-primary/40 hover:text-primary dark:border-sky-300/20 dark:bg-[#0d1f38]/65 cursor-pointer sm:h-8 sm:w-8",
            copied &&
              "border-emerald-400/50 bg-emerald-500/12 text-emerald-700 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-300",
            className
          )}
        >
          {triggerContent}
        </motion.button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          collisionPadding={12}
          onClick={stopLinkNavigation}
          onPointerDownOutside={(e) => e.stopPropagation()}
          className="liquid-glass-modal z-[60] min-w-[196px] rounded-2xl p-1.5 text-foreground animate-in fade-in-0 zoom-in-95"
        >
          <div className="px-2.5 py-1.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Share opportunity
            </p>
          </div>

          <DropdownMenu.Item
            onSelect={(e) => e.preventDefault()}
            onClick={(e) => handleExternalShare("whatsapp", e)}
            className="flex cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium outline-none transition-colors hover:bg-emerald-500/12 focus:bg-emerald-500/12"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <WhatsAppIcon className="h-4 w-4" />
            </span>
            <span>WhatsApp</span>
          </DropdownMenu.Item>

          <DropdownMenu.Item
            onSelect={(e) => e.preventDefault()}
            onClick={(e) => handleExternalShare("linkedin", e)}
            className="flex cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium outline-none transition-colors hover:bg-[#0A66C2]/12 focus:bg-[#0A66C2]/12"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0A66C2]/15 text-[#0A66C2] dark:text-sky-400">
              <LinkedInIcon className="h-4 w-4" />
            </span>
            <span>LinkedIn</span>
          </DropdownMenu.Item>

          <DropdownMenu.Separator className="my-1 h-px bg-border/60" />

          <DropdownMenu.Item
            onSelect={(e) => void handleCopy(e)}
            className="flex cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium outline-none transition-colors hover:bg-primary/10 focus:bg-primary/10"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/12 text-primary">
              {copied ? (
                <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              ) : (
                <Link2 className="h-4 w-4" aria-hidden="true" />
              )}
            </span>
            <span>{copied ? "Link copied!" : "Copy link"}</span>
          </DropdownMenu.Item>

          {/* Hidden accessible summary reference so share message stays memoized */}
          <span className="sr-only">{shareMessage}</span>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

/**
 * Inline Liquid Glass share bar for the Opportunity Detail page so individual
 * WhatsApp, LinkedIn, and Copy Link buttons are always one tap away.
 */
export function ShareOptionsBar({
  title,
  slug,
  className,
}: {
  title: string;
  slug: string;
  className?: string;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    const url = buildOpportunityUrl(slug);
    const ok = await copyTextToClipboard(url);
    if (ok) {
      setCopied(true);
      toast.success(`Link copied for "${title}"`);
      window.setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error("Could not copy link. Please copy it manually.");
    }
  };

  const handleShare = (platform: "whatsapp" | "linkedin") => {
    const url = buildOpportunityUrl(slug);
    const href =
      platform === "whatsapp"
        ? `https://wa.me/?text=${encodeURIComponent(buildShareText(title, url))}`
        : `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
    window.open(href, "_blank", "noopener,noreferrer");
  };

  const handleNative = async () => {
    const url = buildOpportunityUrl(slug);
    try {
      await navigator.share({
        title,
        text: `${title} — IEEE Kerala Hub`,
        url,
      });
    } catch {
      // User cancelled or unsupported.
    }
  };

  const [canNativeShare, setCanNativeShare] = React.useState(false);
  React.useEffect(() => {
    setCanNativeShare(isNativeSharePreferred());
  }, []);

  const pillBase =
    "liquid-glass-panel inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-all duration-200 cursor-pointer";

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-2",
        className
      )}
    >
      <span className="mr-1 text-xs font-semibold text-muted-foreground">
        Share:
      </span>

      {canNativeShare && (
        <motion.button
          type="button"
          onClick={() => void handleNative()}
          whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
          className={cn(
            pillBase,
            "border-primary/35 text-primary hover:bg-primary/10"
          )}
        >
          <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
          Share Sheet
        </motion.button>
      )}

      <motion.button
        type="button"
        onClick={() => handleShare("whatsapp")}
        whileHover={prefersReducedMotion ? undefined : { y: -1 }}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
        className={cn(
          pillBase,
          "text-emerald-700 hover:border-emerald-400/50 hover:bg-emerald-500/12 dark:text-emerald-300"
        )}
      >
        <WhatsAppIcon className="h-3.5 w-3.5" />
        WhatsApp
      </motion.button>

      <motion.button
        type="button"
        onClick={() => handleShare("linkedin")}
        whileHover={prefersReducedMotion ? undefined : { y: -1 }}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
        className={cn(
          pillBase,
          "text-[#0A66C2] hover:border-[#0A66C2]/50 hover:bg-[#0A66C2]/12 dark:text-sky-300"
        )}
      >
        <LinkedInIcon className="h-3.5 w-3.5" />
        LinkedIn
      </motion.button>

      <motion.button
        type="button"
        onClick={() => void handleCopy()}
        whileHover={prefersReducedMotion ? undefined : { y: -1 }}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
        className={cn(
          pillBase,
          copied
            ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
            : "text-foreground/85 hover:border-primary/40 hover:text-primary"
        )}
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            Copied!
          </>
        ) : (
          <>
            <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
            Copy Link
          </>
        )}
      </motion.button>
    </div>
  );
}
