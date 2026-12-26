"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import {
  DEFAULT_INSTINCT_SETTINGS,
  type AssistantRoleScope,
  type InstinctSettings,
} from "@/lib/instinct/config";
import { InstinctAssistant } from "@/components/ai/instinct-assistant";

export function GlobalAiWidget() {
  const pathname = usePathname();
  const [settings, setSettings] = React.useState<InstinctSettings>(
    DEFAULT_INSTINCT_SETTINGS
  );
  const [roleScope, setRoleScope] = React.useState<AssistantRoleScope>("public");
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    fetch("/api/settings/instinct", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (data.settings) setSettings(data.settings);
        if (data.userRole) setRoleScope(data.userRole);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  // Hide floating widget on the dedicated /ai-assistant page to avoid duplication
  if (!ready || !settings.enabled || !settings.floatingEnabled) return null;
  if (pathname === "/ai-assistant") return null;

  // Always keep floating widget UI generic without revealing user roles
  return (
    <InstinctAssistant
      variant="floating"
      roleScope={
        pathname.startsWith("/admin") || pathname.startsWith("/dev") || pathname.startsWith("/portal")
          ? roleScope
          : "public"
      }
      settings={settings}
    />
  );
}
