"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
  CalendarDays,
  Compass,
  Home,
  Sparkles,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

const TAB_ITEMS = [
  { href: "/", label: "Home", icon: Home, matchExact: true },
  { href: "/opportunities", label: "Explore", icon: Compass },
  { href: "/category/tech-events-fests-workshops", label: "Events", icon: CalendarDays },
  { href: "/ai-assistant", label: "AI Bot", icon: Sparkles },
  { href: "/about", label: "About", icon: Users },
] as const;

const HIDDEN_PREFIXES = ["/admin", "/dev", "/portal", "/login", "/signup"];

function isTabActive(pathname: string, href: string, matchExact?: boolean): boolean {
  if (matchExact) return pathname === href;
  if (href === "/opportunities") {
    return (
      pathname === "/opportunities" ||
      pathname.startsWith("/opportunities/") ||
      (pathname.startsWith("/category/") &&
        !pathname.startsWith("/category/tech-events-fests-workshops"))
    );
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function LiquidGlassTabBar() {
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();
  const navRef = React.useRef<HTMLElement>(null);
  const [spotlight, setSpotlight] = React.useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 50,
    active: false,
  });

  if (HIDDEN_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return null;
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (prefersReducedMotion || !navRef.current) return;
    const rect = navRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setSpotlight({ x, y, active: true });
  };

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 flex justify-center px-3 xl:hidden"
    >
      <nav
        ref={navRef}
        aria-label="Mobile bottom navigation"
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setSpotlight((s) => ({ ...s, active: false }))}
        className="liquid-glass-capsule pointer-events-auto relative grid w-full max-w-[27rem] grid-cols-5 items-center overflow-hidden rounded-full p-1.5"
      >
        {/* Dynamic specular refraction glow following pointer / touch */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full transition-opacity duration-300"
          style={{
            opacity: spotlight.active ? 1 : 0,
            background: `radial-gradient(120px circle at ${spotlight.x}% ${spotlight.y}%, rgba(56, 189, 248, 0.24), transparent 70%)`,
          }}
        />

        {TAB_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isTabActive(
            pathname,
            item.href,
            "matchExact" in item ? item.matchExact : false
          );

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className="group relative z-10 flex min-h-[46px] min-w-0 flex-col items-center justify-center rounded-full py-1.5 outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {active && (
                <motion.span
                  layoutId="mobile-liquid-pill"
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : {
                          type: "spring",
                          stiffness: 420,
                          damping: 28,
                          mass: 0.72,
                        }
                  }
                  className="liquid-glass-indicator pointer-events-none absolute inset-0.5 rounded-full"
                  aria-hidden="true"
                />
              )}

              <motion.span
                whileTap={prefersReducedMotion ? undefined : { scale: 0.88 }}
                animate={
                  prefersReducedMotion
                    ? undefined
                    : { y: active ? -1 : 0, scale: active ? 1.08 : 1 }
                }
                transition={{ type: "spring", stiffness: 460, damping: 26 }}
                className={cn(
                  "relative flex flex-col items-center gap-0.5 transition-colors",
                  active
                    ? "text-[#005282] dark:text-sky-200"
                    : "text-foreground/65 group-hover:text-foreground"
                )}
              >
                <Icon
                  className={cn(
                    "h-[19px] w-[19px] transition-all",
                    active && "stroke-[2.35]"
                  )}
                  aria-hidden="true"
                />
                <span
                  className={cn(
                    "text-[10px] leading-none tracking-tight whitespace-nowrap",
                    active ? "font-bold" : "font-medium"
                  )}
                >
                  {item.label}
                </span>
              </motion.span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
