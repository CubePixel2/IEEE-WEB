"use client";

import * as React from "react";

const COOKIE_NAME = "ieee_recent_cats";
const MAX_RECENT = 5;
const MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

/**
 * Lightweight, privacy-safe cookie tracker storing up to 5 recently viewed
 * category slugs so personalized recommendations stay fresh without DB writes.
 */
export function TrackCategoryView({
  categorySlug,
}: {
  categorySlug: string | null | undefined;
}) {
  React.useEffect(() => {
    if (!categorySlug) return;
    const clean = categorySlug.trim().toLowerCase();
    if (!/^[a-z0-9-]+$/.test(clean)) return;

    try {
      const existingRaw = document.cookie
        .split("; ")
        .find((row) => row.startsWith(`${COOKIE_NAME}=`))
        ?.split("=")[1];
      const existing = existingRaw
        ? decodeURIComponent(existingRaw)
            .split(",")
            .map((s) => s.trim().toLowerCase())
            .filter((s) => s && s !== clean && /^[a-z0-9-]+$/.test(s))
        : [];
      const updated = [clean, ...existing].slice(0, MAX_RECENT);
      document.cookie = `${COOKIE_NAME}=${encodeURIComponent(
        updated.join(",")
      )}; path=/; max-age=${MAX_AGE_SECONDS}; SameSite=Lax`;
    } catch {
      // Non-fatal if cookies are restricted.
    }
  }, [categorySlug]);

  return null;
}
