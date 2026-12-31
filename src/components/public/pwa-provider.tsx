"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Download, Share, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  prompt: () => Promise<void>;
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const DISMISS_KEY = "ieee_hub_pwa_dismissed_at";
const DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

interface PwaContextValue {
  canInstall: boolean;
  isIosSafari: boolean;
  isInstalled: boolean;
  promptInstall: () => Promise<"accepted" | "dismissed" | "ios" | "unavailable">;
}

const PwaContext = React.createContext<PwaContextValue>({
  canInstall: false,
  isIosSafari: false,
  isInstalled: false,
  promptInstall: async () => "unavailable",
});

export function usePwaInstall() {
  return React.useContext(PwaContext);
}

function detectStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
  );
}

function detectIosSafari(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  const isIos = /iPad|iPhone|iPod/.test(ua);
  const isWebKit = /WebKit/.test(ua);
  const isOtherIosBrowser = /CriOS|FxiOS|OPiOS|EdgiOS/.test(ua);
  return isIos && isWebKit && !isOtherIosBrowser;
}

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const prefersReducedMotion = useReducedMotion();
  const [deferredPrompt, setDeferredPrompt] =
    React.useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = React.useState(false);
  const [isIosSafari, setIsIosSafari] = React.useState(false);
  const [bannerDismissed, setBannerDismissed] = React.useState(true);
  const [showIosGuide, setShowIosGuide] = React.useState(false);

  React.useEffect(() => {
    const standalone = detectStandalone();
    setIsInstalled(standalone);
    setIsIosSafari(!standalone && detectIosSafari());

    // Respect prior dismissal for 7 days.
    try {
      const dismissedAt = Number(window.localStorage.getItem(DISMISS_KEY) || "0");
      setBannerDismissed(
        standalone || (dismissedAt > 0 && Date.now() - dismissedAt < DISMISS_COOLDOWN_MS)
      );
    } catch {
      setBannerDismissed(standalone);
    }

    // Register service worker safely on HTTPS or localhost.
    if (
      "serviceWorker" in navigator &&
      (window.location.protocol === "https:" ||
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1")
    ) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .catch(() => {
          // Non-fatal in restricted/in-app browsers.
        });
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setShowIosGuide(false);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  const promptInstall = React.useCallback(async () => {
    if (isInstalled) return "unavailable" as const;
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === "accepted") {
          setIsInstalled(true);
          setDeferredPrompt(null);
        }
        return choice.outcome;
      } catch {
        return "unavailable" as const;
      }
    }
    if (isIosSafari) {
      setShowIosGuide(true);
      return "ios" as const;
    }
    return "unavailable" as const;
  }, [deferredPrompt, isInstalled, isIosSafari]);

  const dismissBanner = () => {
    setBannerDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // Ignore storage restrictions.
    }
  };

  const canInstall = !isInstalled && (Boolean(deferredPrompt) || isIosSafari);
  const showBanner = canInstall && !bannerDismissed && !showIosGuide;

  const value = React.useMemo(
    () => ({ canInstall, isIosSafari, isInstalled, promptInstall }),
    [canInstall, isIosSafari, isInstalled, promptInstall]
  );

  return (
    <PwaContext.Provider value={value}>
      {children}

      {/* Subtle dismissible Install App prompt (sits clear of bottom tab bar & AI button) */}
      <AnimatePresence>
        {showBanner && (
          <motion.div
            initial={prefersReducedMotion ? undefined : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: 18 }}
            transition={{ duration: 0.25 }}
            className="fixed bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+4.75rem)] left-3 right-3 z-40 mx-auto max-w-sm xl:bottom-5 xl:left-5 xl:right-auto xl:mx-0"
          >
            <div className="liquid-glass-modal flex items-center gap-3 rounded-2xl p-3 shadow-xl">
              <img
                src="/icons/icon-192.png"
                alt=""
                className="h-10 w-10 shrink-0 rounded-xl shadow-sm"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-sm font-bold text-foreground">
                  Install IEEE Hub
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  Quick access &amp; offline support
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={() => void promptInstall()}
                className="h-8 shrink-0 rounded-full bg-[#00629B] px-3 text-xs text-white hover:bg-[#004f7c] dark:bg-sky-500 dark:text-[#051324] dark:hover:bg-sky-400"
              >
                <Download className="h-3.5 w-3.5" />
                Install
              </Button>
              <button
                type="button"
                onClick={dismissBanner}
                aria-label="Dismiss install prompt"
                className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Lightweight iOS Safari Home Screen guide */}
      <AnimatePresence>
        {showIosGuide && (
          <motion.div
            initial={prefersReducedMotion ? undefined : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0 }}
            onClick={() => setShowIosGuide(false)}
            className="fixed inset-0 z-[80] flex items-end justify-center bg-slate-950/50 p-4 backdrop-blur-xs sm:items-center"
          >
            <motion.div
              initial={prefersReducedMotion ? undefined : { y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={prefersReducedMotion ? undefined : { y: 24, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="liquid-glass-modal w-full max-w-sm rounded-3xl p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src="/icons/apple-touch-icon.png"
                    alt=""
                    className="h-10 w-10 rounded-xl shadow-sm"
                  />
                  <div>
                    <h2 className="font-display text-base font-bold text-foreground">
                      Install IEEE Hub on iOS
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Add it to your Home Screen
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIosGuide(false)}
                  aria-label="Close instructions"
                  className="rounded-lg p-1 text-muted-foreground hover:bg-muted cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="space-y-2.5 text-sm text-foreground/90">
                <li className="flex items-center gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/12 text-xs font-bold text-primary">
                    1
                  </span>
                  <span>
                    Tap the <Share className="inline h-4 w-4 text-primary" />{" "}
                    <strong>Share</strong> button in Safari.
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/12 text-xs font-bold text-primary">
                    2
                  </span>
                  <span>
                    Select <strong>Add to Home Screen</strong>.
                  </span>
                </li>
              </ol>
              <Button
                type="button"
                className="w-full"
                onClick={() => setShowIosGuide(false)}
              >
                Got it
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PwaContext.Provider>
  );
}

/**
 * Reusable "Install App" button shown only when installation is supported
 * and the app is not already running in standalone mode.
 */
export function InstallAppButton({
  className,
  size = "sm",
  variant = "outline",
}: {
  className?: string;
  size?: "sm" | "default";
  variant?: "outline" | "default" | "ghost";
}) {
  const { canInstall, promptInstall } = usePwaInstall();

  if (!canInstall) return null;

  return (
    <Button
      type="button"
      size={size}
      variant={variant}
      onClick={() => void promptInstall()}
      className={cn("gap-1.5", className)}
    >
      <Download className="h-3.5 w-3.5" aria-hidden="true" />
      Install App
    </Button>
  );
}
