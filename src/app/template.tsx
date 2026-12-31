"use client";

import * as React from "react";

// Keep route renders free of CSS transforms/stacking contexts so fixed headers,
// bottom navigation bars, and portaled dropdowns stay pinned to the viewport.
export default function Template({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
