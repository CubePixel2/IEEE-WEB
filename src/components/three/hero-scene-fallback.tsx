"use client";

import { cn } from "@/lib/utils";

const MOBILE_STARS = [
  { top: "14%", left: "16%", delay: "0s", size: "h-1.5 w-1.5", color: "bg-sky-400" },
  { top: "24%", left: "78%", delay: "0.7s", size: "h-1 w-1", color: "bg-emerald-400" },
  { top: "42%", left: "12%", delay: "1.4s", size: "h-1 w-1", color: "bg-cyan-300" },
  { top: "68%", left: "84%", delay: "0.4s", size: "h-1.5 w-1.5", color: "bg-sky-400" },
  { top: "78%", left: "22%", delay: "1.9s", size: "h-1 w-1", color: "bg-emerald-400" },
  { top: "30%", left: "58%", delay: "2.3s", size: "h-1 w-1", color: "bg-sky-300" },
  { top: "60%", left: "40%", delay: "1.1s", size: "h-1 w-1", color: "bg-cyan-400" },
  { top: "18%", left: "42%", delay: "2.8s", size: "h-1.5 w-1.5", color: "bg-emerald-400" },
];

/**
 * Subtle pulsing skeleton displayed briefly while detecting device capability
 * or fetching the lazy 3D hero scene chunk on capable desktop devices.
 */
export function HeroSceneSkeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative flex h-full w-full items-center justify-center overflow-hidden select-none",
        className
      )}
    >
      <div className="relative h-64 w-64 sm:h-80 sm:w-80">
        <div className="absolute inset-4 animate-pulse rounded-full bg-gradient-to-tr from-[#00629B]/22 via-sky-400/16 to-emerald-400/20 blur-3xl" />
        <div className="absolute inset-3 animate-pulse rounded-full border border-[#00629B]/20 dark:border-sky-400/25" />
        <div className="absolute inset-12 animate-pulse rounded-full border border-dashed border-emerald-500/20 dark:border-emerald-400/25" />
        <div className="absolute inset-20 animate-pulse rounded-full bg-[#00629B]/10 dark:bg-sky-400/10" />
      </div>
    </div>
  );
}

/**
 * Lightweight 60fps CSS 3D orbital crystal fallback (zero Three.js dependency).
 * Renders crisp orbital rings + geodesic crystal on mobile, low-end hardware,
 * slow connections, or when prefers-reduced-motion / WebGL fallback triggers.
 */
export function HeroSceneFallback({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative flex h-full w-full items-center justify-center overflow-hidden select-none",
        className
      )}
    >
      {/* Twinkling starfield nodes */}
      {MOBILE_STARS.map((star, idx) => (
        <span
          key={idx}
          className={cn(
            "animate-twinkle pointer-events-none absolute rounded-full opacity-70",
            star.size,
            star.color
          )}
          style={{ top: star.top, left: star.left, animationDelay: star.delay }}
        />
      ))}

      <div
        className="relative h-64 w-64 sm:h-80 sm:w-80"
        style={{ perspective: "900px" }}
      >
        {/* Ambient radial core bloom */}
        <div className="absolute inset-4 rounded-full bg-gradient-to-tr from-[#00629B]/35 via-sky-400/25 to-emerald-400/30 blur-3xl" />

        {/* Orbital Ring 1 — Electric Cyan (tilted 3D plane, GPU composited) */}
        <div
          className="absolute inset-0 will-change-transform"
          style={{ transform: "rotateX(66deg) rotateY(18deg) translateZ(0)", transformStyle: "preserve-3d" }}
        >
          <div className="h-full w-full rounded-full border-2 border-[#00629B]/45 dark:border-sky-400/55 shadow-[0_0_24px_rgba(56,189,248,0.28)] will-change-transform animate-[orbitSpin3D_14s_linear_infinite]">
            <span className="absolute -top-2 left-1/2 h-3.5 w-3.5 -translate-x-1/2 rounded-full bg-[#00629B] shadow-[0_0_14px_rgba(56,189,248,0.95)] dark:bg-sky-300" />
            <span className="absolute -bottom-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-sky-400 shadow-[0_0_10px_rgba(56,189,248,0.85)]" />
          </div>
        </div>

        {/* Orbital Ring 2 — PES Emerald (counter-tilted 3D plane, GPU composited) */}
        <div
          className="absolute inset-5 will-change-transform"
          style={{ transform: "rotateX(62deg) rotateY(-42deg) translateZ(0)", transformStyle: "preserve-3d" }}
        >
          <div className="h-full w-full rounded-full border-[1.5px] border-emerald-500/55 dark:border-emerald-400/60 shadow-[0_0_20px_rgba(16,185,129,0.24)] will-change-transform animate-[orbitSpin3D_19s_linear_infinite_reverse]">
            <span className="absolute -bottom-2 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-emerald-500 shadow-[0_0_14px_rgba(16,185,129,0.95)] dark:bg-emerald-300" />
          </div>
        </div>

        {/* Orbital Ring 3 — Outer IEEE Blue Halo */}
        <div
          className="absolute -inset-2 will-change-transform"
          style={{ transform: "rotateX(72deg) rotateZ(24deg) translateZ(0)", transformStyle: "preserve-3d" }}
        >
          <div className="h-full w-full rounded-full border border-dashed border-[#00629B]/30 dark:border-sky-300/35 will-change-transform animate-[orbitSpin3D_28s_linear_infinite]" />
        </div>

        {/* Floating 3D Geodesic Crystal Core (no backdrop-blur inside animated 3D transform!) */}
        <div className="absolute inset-12 flex items-center justify-center sm:inset-16">
          <div className="animate-crystal-3d flex h-full w-full items-center justify-center rounded-full border border-sky-400/40 bg-[radial-gradient(circle_at_35%_30%,rgba(125,211,252,0.34),rgba(0,98,155,0.2)_52%,rgba(16,185,129,0.22))] shadow-[inset_0_1px_18px_rgba(56,189,248,0.28),0_0_32px_rgba(0,98,155,0.22)]">
            <svg
              viewBox="0 0 100 100"
              className="h-24 w-24 text-[#00629B]/85 dark:text-sky-300/90 sm:h-28 sm:w-28"
              fill="none"
            >
              <polygon
                points="50,6 90,29 90,71 50,94 10,71 10,29"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <polygon
                points="50,6 90,71 10,71"
                stroke="currentColor"
                strokeWidth="1.1"
                opacity="0.65"
              />
              <polygon
                points="50,94 90,29 10,29"
                stroke="#10b981"
                strokeWidth="1.1"
                opacity="0.7"
              />
              <line x1="50" y1="6" x2="50" y2="94" stroke="currentColor" strokeWidth="0.7" opacity="0.35" />
              <circle cx="50" cy="50" r="7" fill="currentColor" opacity="0.85" />
              <circle cx="50" cy="50" r="14" stroke="#10b981" strokeWidth="0.8" opacity="0.45" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
