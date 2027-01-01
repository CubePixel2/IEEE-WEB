"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  Bookmark,
  Briefcase,
  Calendar,
  ChevronDown,
  Compass,
  Cpu,
  GraduationCap,
  Menu,
  X,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";
import { HeaderAuthMenu } from "@/components/public/header-auth-menu";
import { Button } from "@/components/ui/button";

const EXPLORE_ITEMS = [
  {
    href: "/opportunities",
    label: "All Opportunities",
    description: "Browse, search & filter every verified listing",
    icon: Compass,
    tone: "text-[#00629B] bg-sky-500/12 dark:text-sky-300",
  },
  {
    href: "/category/ieee-pes-updates",
    label: "IEEE & PES Updates",
    description: "Chapter calls, grants & announcements",
    icon: Zap,
    tone: "text-[#00629B] bg-sky-500/12 dark:text-sky-300",
  },
  {
    href: "/category/emerging-tech-news",
    label: "Emerging Tech News",
    description: "AI, energy, chips & deep-tech briefs",
    icon: Cpu,
    tone: "text-teal-700 bg-teal-500/12 dark:text-teal-300",
  },
  {
    href: "/category/scholarships",
    label: "Scholarships",
    description: "Funding, fellowships & research awards",
    icon: GraduationCap,
    tone: "text-amber-700 bg-amber-500/12 dark:text-amber-300",
  },
  {
    href: "/category/tech-events-fests-workshops",
    label: "Events & Workshops",
    description: "Hackathons, congresses & campus fests",
    icon: Calendar,
    tone: "text-violet-700 bg-violet-500/12 dark:text-violet-300",
  },
  {
    href: "/category/jobs-internships",
    label: "Jobs & Internships",
    description: "Engineering roles & student internships",
    icon: Briefcase,
    tone: "text-rose-700 bg-rose-500/12 dark:text-rose-300",
  },
];

const PRIMARY_LINKS = [
  { href: "/", label: "Home" },
  // Explore dropdown sits at index 1 in the capsule
  { href: "/success-stories", label: "Stories" },
  { href: "/newsletter", label: "Newsletter" },
  { href: "/ai-assistant", label: "AI Bot" },
  { href: "/about", label: "About" },
];

const MOBILE_MAIN_LINKS = [
  { href: "/", label: "Home" },
  { href: "/opportunities", label: "All Opportunities" },
  { href: "/success-stories", label: "Success Stories" },
  { href: "/ai-assistant", label: "AI Bot" },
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

function isExploreActive(pathname: string) {
  return (
    pathname === "/opportunities" ||
    pathname.startsWith("/opportunities/") ||
    pathname.startsWith("/category/") ||
    pathname === "/saved"
  );
}

function ExploreDropdown({
  pathname,
  layoutId,
  compact = false,
}: {
  pathname: string;
  layoutId: string;
  compact?: boolean;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [open, setOpen] = React.useState(false);
  const active = isExploreActive(pathname);

  return (
    <DropdownMenuPrimitive.Root modal={false} open={open} onOpenChange={setOpen}>
      <DropdownMenuPrimitive.Trigger asChild>
        <button
          type="button"
          aria-expanded={open}
          className={cn(
            "relative inline-flex items-center gap-1 rounded-full font-medium transition-colors duration-200 whitespace-nowrap cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring",
            compact ? "px-3 py-1.5 text-xs" : "px-3.5 py-1.5 text-[13px]",
            active || open
              ? "font-semibold text-[#004c78] dark:text-sky-100"
              : "text-foreground/75 hover:bg-white/55 hover:text-foreground dark:hover:bg-sky-300/10"
          )}
        >
          {active && (
            <motion.span
              layoutId={layoutId}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { type: "spring", stiffness: 420, damping: 28, mass: 0.72 }
              }
              className="liquid-glass-indicator pointer-events-none absolute inset-0 -z-10 rounded-full"
              aria-hidden="true"
            />
          )}
          <span>Explore</span>
          <ChevronDown
            className={cn(
              "h-3.5 w-3.5 opacity-70 transition-transform duration-200",
              open && "rotate-180"
            )}
            aria-hidden="true"
          />
        </button>
      </DropdownMenuPrimitive.Trigger>

      <DropdownMenuPrimitive.Portal>
        <DropdownMenuPrimitive.Content
          align="center"
          sideOffset={12}
          collisionPadding={12}
          className="liquid-glass-modal z-[60] w-[300px] rounded-2xl p-2 text-foreground shadow-2xl"
        >
          <div className="px-2.5 pt-1 pb-1.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Tracks &amp; Directory
            </p>
          </div>
          <div className="space-y-0.5">
            {EXPLORE_ITEMS.map((item) => {
              const Icon = item.icon;
              const itemActive = isLinkActive(pathname, item.href);
              return (
                <DropdownMenuPrimitive.Item key={item.href} asChild>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-xl px-2.5 py-2 outline-none transition-colors",
                      itemActive
                        ? "bg-primary/10 text-primary dark:bg-sky-500/18 dark:text-sky-200"
                        : "hover:bg-primary/8 focus:bg-primary/8"
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                        item.tone
                      )}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[13px] font-semibold leading-tight text-foreground">
                        {item.label}
                      </span>
                      <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                        {item.description}
                      </span>
                    </span>
                  </Link>
                </DropdownMenuPrimitive.Item>
              );
            })}
          </div>
          <DropdownMenuPrimitive.Separator className="my-1.5 h-px bg-border/60" />
          <DropdownMenuPrimitive.Item asChild>
            <Link
              href="/saved"
              onClick={() => setOpen(false)}
              className="flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-xs font-semibold text-foreground outline-none transition-colors hover:bg-primary/8 focus:bg-primary/8"
            >
              <span className="inline-flex items-center gap-2">
                <Bookmark className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Saved Opportunities
              </span>
              <ArrowUpRight className="h-3.5 w-3.5 opacity-55" aria-hidden="true" />
            </Link>
          </DropdownMenuPrimitive.Item>
        </DropdownMenuPrimitive.Content>
      </DropdownMenuPrimitive.Portal>
    </DropdownMenuPrimitive.Root>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const navLinkClass = (active: boolean, compact = false) =>
    cn(
      "relative rounded-full font-medium transition-colors duration-200 whitespace-nowrap",
      compact ? "px-3 py-1.5 text-xs" : "px-3.5 py-1.5 text-[13px]",
      active
        ? "font-semibold text-[#004c78] dark:text-sky-100"
        : "text-foreground/75 hover:bg-white/55 hover:text-foreground dark:hover:bg-sky-300/10"
    );

  return (
    <>
      <header
        className={cn(
          "fixed top-0 left-0 right-0 z-50 w-full transition-[background-color,box-shadow,backdrop-filter,border-color] duration-300",
          scrolled
            ? "liquid-glass liquid-glass-scrolled rounded-none border-x-0 border-t-0"
            : "border-b border-transparent bg-transparent max-xl:liquid-glass max-xl:rounded-none max-xl:border-x-0 max-xl:border-t-0"
        )}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Left: Brand */}
          <Link
            href="/"
            className="relative z-10 flex min-w-0 shrink items-center gap-2.5 rounded-full pr-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:shrink-0"
            aria-label="IEEE Kerala Hub Home"
          >
            <IeeeLogoMark className="h-8 w-8 rounded-[9px] shadow-sm sm:h-9 sm:w-9" />
            <div className="flex min-w-0 flex-col leading-none">
              <span className="truncate font-display text-[14px] font-bold tracking-tight text-foreground sm:text-[15px]">
                IEEE Kerala Hub
              </span>
              <span className="mt-0.5 truncate text-[10.5px] font-medium text-muted-foreground sm:text-[11px]">
                Opportunity &amp; Info Portal
              </span>
            </div>
          </Link>

          {/* Center: Clean Floating Liquid Glass Capsule (Desktop) */}
          <nav
            aria-label="Main navigation"
            className={cn(
              "relative z-10 hidden items-center gap-1 rounded-full p-1 transition-all duration-300 xl:flex",
              scrolled ? "bg-white/35 dark:bg-white/[0.04]" : "liquid-glass-capsule"
            )}
          >
            {/* Home */}
            <Link
              href={PRIMARY_LINKS[0].href}
              aria-current={isLinkActive(pathname, PRIMARY_LINKS[0].href) ? "page" : undefined}
              className={navLinkClass(isLinkActive(pathname, PRIMARY_LINKS[0].href))}
            >
              {isLinkActive(pathname, PRIMARY_LINKS[0].href) && (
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
              {PRIMARY_LINKS[0].label}
            </Link>

            {/* Explore Dropdown */}
            <ExploreDropdown pathname={pathname} layoutId="liquid-nav-pill" />

            {/* Stories, Newsletter, AI Bot, About */}
            {PRIMARY_LINKS.slice(1).map((link) => {
              const active = isLinkActive(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={navLinkClass(active)}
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

          {/* Center: Compact Tablet Capsule */}
          <nav
            aria-label="Primary navigation"
            className="liquid-glass-capsule relative z-10 hidden items-center gap-0.5 rounded-full p-1 md:flex xl:hidden"
          >
            <Link
              href="/"
              aria-current={isLinkActive(pathname, "/") ? "page" : undefined}
              className={navLinkClass(isLinkActive(pathname, "/"), true)}
            >
              {isLinkActive(pathname, "/") && (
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
              Home
            </Link>
            <ExploreDropdown pathname={pathname} layoutId="tablet-liquid-pill" compact />
            <Link
              href="/ai-assistant"
              aria-current={isLinkActive(pathname, "/ai-assistant") ? "page" : undefined}
              className={navLinkClass(isLinkActive(pathname, "/ai-assistant"), true)}
            >
              {isLinkActive(pathname, "/ai-assistant") && (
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
              AI Bot
            </Link>
            <Link
              href="/about"
              aria-current={isLinkActive(pathname, "/about") ? "page" : undefined}
              className={navLinkClass(isLinkActive(pathname, "/about"), true)}
            >
              {isLinkActive(pathname, "/about") && (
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
              About
            </Link>
          </nav>

          {/* Right: Actions */}
          <div className="relative z-10 flex shrink-0 items-center gap-2">
            <ThemeToggle />

            <HeaderAuthMenu />

            {/* Mobile / Tablet Menu Drawer */}
            <DialogPrimitive.Root open={mobileOpen} onOpenChange={setMobileOpen}>
              <DialogPrimitive.Trigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="liquid-glass-pill h-9 w-9 rounded-full xl:hidden"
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
                        <div className="flex shrink-0 items-center justify-between border-b border-border pb-3.5">
                          <div className="flex items-center gap-2.5">
                            <IeeeLogoMark className="h-8 w-8" />
                            <DialogPrimitive.Title className="font-display text-sm font-bold text-foreground">
                              IEEE Kerala Hub
                            </DialogPrimitive.Title>
                          </div>
                          <DialogPrimitive.Close
                            aria-label="Close navigation menu"
                            className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground cursor-pointer"
                          >
                            <X className="h-4.5 w-4.5" />
                          </DialogPrimitive.Close>
                        </div>
                        <DialogPrimitive.Description className="sr-only">
                          Browse opportunities, categories, stories, newsletter, and account settings.
                        </DialogPrimitive.Description>

                        {/* Single smooth scrollable body keeping header fixed and preventing any clipping */}
                        <div className="-mr-1 mt-3 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain pr-1 pb-6">
                          <nav
                            className="flex flex-col gap-4"
                            aria-label="Mobile navigation"
                          >
                            <div className="space-y-0.5">
                              <p className="px-3 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                                Menu
                              </p>
                              {MOBILE_MAIN_LINKS.map((link) => {
                                const active = isLinkActive(pathname, link.href);
                                return (
                                  <Link
                                    key={link.href}
                                    href={link.href}
                                    onClick={() => setMobileOpen(false)}
                                    aria-current={active ? "page" : undefined}
                                    className={cn(
                                      "flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition-colors",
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
                            </div>

                            <div className="space-y-0.5">
                              <p className="px-3 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                                Tracks
                              </p>
                              {EXPLORE_ITEMS.slice(1).map((item) => {
                                const Icon = item.icon;
                                const active = isLinkActive(pathname, item.href);
                                return (
                                  <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={() => setMobileOpen(false)}
                                    aria-current={active ? "page" : undefined}
                                    className={cn(
                                      "flex items-center gap-2.5 rounded-xl px-3 py-1.5 text-sm font-medium transition-colors",
                                      active
                                        ? "bg-primary/10 text-primary dark:bg-primary/15"
                                        : "text-foreground/90 hover:bg-secondary"
                                    )}
                                  >
                                    <Icon className="h-4 w-4 shrink-0 opacity-75" aria-hidden="true" />
                                    <span className="truncate">{item.label}</span>
                                  </Link>
                                );
                              })}
                            </div>
                          </nav>

                          <div className="border-t border-border pt-3.5">
                            <HeaderAuthMenu mobile onNavigate={() => setMobileOpen(false)} />
                          </div>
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
