"use client";

import * as React from "react";

/**
 * Registers the service worker on HTTPS / localhost so the site supports
 * browser-native PWA install and basic offline caching without custom UI prompts.
 */
export function PwaProvider({ children }: { children: React.ReactNode }) {
  React.useEffect(() => {
    if (
      "serviceWorker" in navigator &&
      (window.location.protocol === "https:" ||
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1")
    ) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .catch(() => {
          // Non-fatal in restricted or in-app browsers.
        });
    }
  }, []);

  return <>{children}</>;
}
