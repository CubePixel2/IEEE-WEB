"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Menu,
  X,
  ArrowUpRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";
import { HeaderAuthMenu } from "@/components/public/header-auth-menu";
import { InstallAppButton } from "@/components/public/pwa-provider";
import { Button } from "@/components/ui/button";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/opportunities", label: "All Opportunities" },
  { href: "/category/ieee-pes-updates", label: "IEEE & PES" },
  { href: "/category/emerging-tech-news", label: "Tech News" },
  { href: "/category/scholarships", label: "Scholarships" },
  { href: "/category/tech-events-fests-workshops", label: "Events" },
  { href: "/ai-assistant", label: "AI Assistant" },
  { href: "/newsletter", label: "Newsletter" },
  { href: "/about", label: "About" },
];

export function IeeeLogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("h-9 w-9 shrink-0", className)}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="9" className="fill-[#00629B] dark:fill-sky-500" />
      <path
        d="M18 6.5L27.5 18L18 29.5L8.5 18L18 6.5Z"
        stroke="white"
        strokeOpacity="0.35"
        strokeWidth="1.5"
        className="dark:stroke-[#051324]"
      />
      <path
        d="M18 9.5L24.5 18L18 26.5L11.5 18L18 9.5Z"
        fill="white"
        fillOpacity="0.16"
        className="dark:fill-[#051324]"
      />
      <path
        d="M18 11.5V24.5M14.5 18L18 14L21.5 18M15 21.5L18 24.5L21 21.5"
        stroke="white"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="dark:stroke-[#051324]"
      />
      <circle cx="18" cy="11.5" r="1.5" className="fill-white dark:fill-[#051324]" />
    </svg>
  );
}

function isLinkActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader() {
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header
        className={cn(
          "fixed top-0 left-0 right-0 z-50 w-full transition-shadow duration-300",
          scrolled ? "liquid-glass liquid-glass-scrolled" : "liquid-glass",
          "rounded-none border-x-0 border-t-0"
        )}
      >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          href="/"
          className="relative z-10 flex min-w-0 shrink items-center gap-2 rounded-full pr-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:shrink-0 sm:gap-2.5"
          aria-label="IEEE Kerala Hub Home"
        >
          <IeeeLogoMark className="h-8 w-8 sm:h-9 sm:w-9 shadow-sm rounded-[9px]" />
          <div className="flex min-w-0 flex-col leading-none">
            <span className="truncate font-display text-[14px] sm:text-[15px] font-bold tracking-tight text-foreground">
              IEEE Kerala Hub
            </span>
            <span className="mt-0.5 truncate text-[10.5px] sm:text-[11px] font-medium text-muted-foreground">
              Opportunity &amp; Info Portal
            </span>
          </div>
        </Link>

        {/* Desktop Floating Liquid Glass Capsule Nav */}
        <nav
          aria-label="Main navigation"
          className="liquid-glass-capsule relative z-10 hidden items-center gap-0.5 rounded-full p-1 xl:flex"
        >
          {NAV_LINKS.map((link) => {
            const active = isLinkActive(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative rounded-full px-2.5 py-1.5 text-[12.5px] font-medium transition-all duration-200 whitespace-nowrap 2xl:px-3 2xl:text-[13px]",
                  active
                    ? "text-[#004c78] dark:text-sky-100 font-semibold"
                    : "text-foreground/75 hover:bg-white/50 hover:text-foreground dark:hover:bg-sky-300/10"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="liquid-nav-pill"
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 420, damping: 28, mass: 0.72 }
                    }
                    className="liquid-glass-indicator pointer-events-none absolute inset-0 -z-10 rounded-full"
                    aria-hidden="true"
                  />
                )}
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Compact Tablet Liquid Glass Capsule Nav */}
        <nav
          aria-label="Primary navigation"
          className="liquid-glass-capsule relative z-10 hidden items-center gap-0.5 rounded-full p-1 md:flex xl:hidden"
        >
          {NAV_LINKS.slice(0, 2)
            .concat(NAV_LINKS.slice(-1))
            .map((link) => {
              const active = isLinkActive(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative rounded-full px-3 py-1.5 text-xs font-medium transition-all duration-200 whitespace-nowrap",
                    active
                      ? "text-[#004c78] dark:text-sky-100 font-semibold"
                      : "text-foreground/75 hover:bg-white/50 hover:text-foreground dark:hover:bg-sky-300/10"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="tablet-liquid-pill"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 420, damping: 28, mass: 0.72 }
                      }
                      className="liquid-glass-indicator pointer-events-none absolute inset-0 -z-10 rounded-full"
                      aria-hidden="true"
                    />
                  )}
                  {link.label}
                </Link>
              );
            })}
        </nav>

        {/* Right Actions */}
        <div className="relative z-10 flex shrink-0 items-center gap-2">
          <InstallAppButton
            label="Install"
            iconOnlyOnMobile
            className="liquid-glass-pill h-9 rounded-full px-2.5 sm:px-3 text-xs font-semibold text-[#004c78] hover:scale-[1.02] active:scale-[0.98] dark:text-sky-200"
          />

          <ThemeToggle />

          <HeaderAuthMenu />

          {/* Mobile Menu Drawer */}
          <DialogPrimitive.Root open={mobileOpen} onOpenChange={setMobileOpen}>
            <DialogPrimitive.Trigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="h-9 w-9 xl:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-4.5 w-4.5" />
              </Button>
            </DialogPrimitive.Trigger>
            <AnimatePresence>
              {mobileOpen && (
                <DialogPrimitive.Portal forceMount>
                  <DialogPrimitive.Overlay asChild forceMount>
                    <motion.div
                      initial={prefersReducedMotion ? undefined : { opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={prefersReducedMotion ? undefined : { opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="fixed inset-0 z-[60] bg-slate-950/55 backdrop-blur-xs"
                    />
                  </DialogPrimitive.Overlay>
                  <DialogPrimitive.Content asChild forceMount aria-label="Navigation menu">
                    <motion.div
                      initial={prefersReducedMotion ? undefined : { x: "100%" }}
                      animate={{ x: 0 }}
                      exit={prefersReducedMotion ? undefined : { x: "100%" }}
                      transition={{
                        type: "spring",
                        stiffness: 340,
                        damping: 32,
                      }}
                      className="liquid-glass fixed inset-y-2 right-2 z-[70] flex w-[min(21rem,88vw)] flex-col rounded-3xl p-5 shadow-2xl focus:outline-none"
                    >
                      <div className="flex items-center justify-between border-b border-border pb-4">
                        <div className="flex items-center gap-2.5">
                          <IeeeLogoMark className="h-8 w-8" />
                          <DialogPrimitive.Title className="font-display text-sm font-bold text-foreground">
                            IEEE Kerala Hub
                          </DialogPrimitive.Title>
                        </div>
                        <DialogPrimitive.Close
                          aria-label="Close navigation menu"
                          className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                        >
                          <X className="h-4.5 w-4.5" />
                        </DialogPrimitive.Close>
                      </div>
                      <DialogPrimitive.Description className="sr-only">
                        Browse opportunities, categories, newsletter, and sign in.
                      </DialogPrimitive.Description>

                      <nav
                        className="mt-4 flex flex-1 flex-col gap-1 overflow-y-auto"
                        aria-label="Mobile navigation"
                      >
                        {NAV_LINKS.map((link) => {
                          const active = isLinkActive(pathname, link.href);
                          return (
                            <Link
                              key={link.href}
                              href={link.href}
                              onClick={() => setMobileOpen(false)}
                              aria-current={active ? "page" : undefined}
                              className={cn(
                                "flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                                active
                                  ? "bg-primary/10 text-primary dark:bg-primary/15"
                                  : "text-foreground hover:bg-secondary"
                              )}
                            >
                              {link.label}
                              <ArrowUpRight className="h-3.5 w-3.5 opacity-40" aria-hidden="true" />
                            </Link>
                          );
                        })}

                        <Link
                          href="/category/jobs-internships"
                          onClick={() => setMobileOpen(false)}
                          aria-current={
                            isLinkActive(pathname, "/category/jobs-internships")
                              ? "page"
                              : undefined
                          }
                          className={cn(
                            "flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                            isLinkActive(pathname, "/category/jobs-internships")
                              ? "bg-primary/10 text-primary dark:bg-primary/15"
                              : "text-foreground hover:bg-secondary"
                          )}
                        >
                          Jobs &amp; Internships
                          <ArrowUpRight className="h-3.5 w-3.5 opacity-40" aria-hidden="true" />
                        </Link>
                      </nav>

                      <div className="space-y-2 border-t border-border pt-4">
                        <InstallAppButton className="w-full justify-center" />
                        <HeaderAuthMenu mobile onNavigate={() => setMobileOpen(false)} />
                      </div>
                    </motion.div>
                  </DialogPrimitive.Content>
                </DialogPrimitive.Portal>
              )}
            </AnimatePresence>
          </DialogPrimitive.Root>
        </div>
      </div>
    </header>
    {/* Spacer reserves exact header height in normal flow so pages never shift */}
    <div aria-hidden="true" className="h-16 shrink-0" />
    </>
  );
}
