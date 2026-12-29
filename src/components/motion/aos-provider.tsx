"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

export function AosProvider() {
  const pathname = usePathname();
  const initializedRef = React.useRef(false);

  React.useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) return;

    let cancelled = false;
    let rafId = 0;
    let timerId: number | undefined;

    async function loadAos() {
      const [{ default: AOS }] = await Promise.all([
        import("aos"),
        import("aos/dist/aos.css"),
      ]);

      if (cancelled) return;

      // Wait until the document finishes loading/streaming before mutating
      // [data-aos] nodes so React selective hydration never sees aos-init early.
      const runAos = () => {
        if (cancelled) return;
        rafId = requestAnimationFrame(() => {
          if (cancelled) return;
          const isMobileViewport = window.innerWidth < 768;
          if (!initializedRef.current) {
            AOS.init({
              duration: isMobileViewport ? 560 : 680,
              easing: "ease-out-cubic",
              once: true,
              offset: isMobileViewport ? 20 : 48,
              throttleDelay: 60,
              disable: () =>
                window.matchMedia("(prefers-reduced-motion: reduce)").matches,
            });
            initializedRef.current = true;
          } else {
            AOS.refreshHard();
          }
        });
      };

      if (!initializedRef.current && document.readyState !== "complete") {
        let ran = false;
        const triggerOnce = () => {
          if (ran || cancelled) return;
          ran = true;
          runAos();
        };
        const onLoad = () => {
          timerId = window.setTimeout(triggerOnce, 100);
        };
        window.addEventListener("load", onLoad, { once: true });
        // Safety fallback on slow mobile networks so animations never stay stuck
        const fallbackId = window.setTimeout(triggerOnce, 900);
        cleanupLoad = () => {
          window.removeEventListener("load", onLoad);
          window.clearTimeout(fallbackId);
        };
      } else {
        timerId = window.setTimeout(runAos, 150);
      }
    }

    let cleanupLoad: (() => void) | undefined;
    void loadAos();

    return () => {
      cancelled = true;
      cleanupLoad?.();
      if (timerId !== undefined) window.clearTimeout(timerId);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [pathname]);

  return null;
}
