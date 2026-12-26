"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

function getSystemScheme(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyScheme(stored: "light" | "dark" | null) {
  if (typeof document === "undefined") return;
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute("content", stored ?? "light dark");
  }
  const effective = stored ?? getSystemScheme();
  document.documentElement.classList.toggle("dark", effective === "dark");
}

export function ThemeToggle() {
  const [rendered, setRendered] = React.useState<"light" | "dark">("light");
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    const readStored = (): "light" | "dark" | null => {
      try {
        const val = localStorage.getItem("color-scheme");
        return val === "light" || val === "dark" ? val : null;
      } catch {
        return null;
      }
    };

    const sync = () => {
      const stored = readStored();
      applyScheme(stored);
      setRendered(stored ?? getSystemScheme());
    };

    sync();

    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystemChange = () => sync();
    const onStorage = (e: StorageEvent) => {
      if (e.key === "color-scheme") sync();
    };

    mq.addEventListener("change", onSystemChange);
    window.addEventListener("storage", onStorage);
    return () => {
      mq.removeEventListener("change", onSystemChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const handleToggle = () => {
    const system = getSystemScheme();
    const target: "light" | "dark" = rendered === "dark" ? "light" : "dark";
    const nextStored = target === system ? null : target;
    try {
      if (nextStored === null) {
        localStorage.removeItem("color-scheme");
      } else {
        localStorage.setItem("color-scheme", nextStored);
      }
    } catch {
      // Proceed even if storage is blocked
    }
    applyScheme(nextStored);
    setRendered(target);
  };

  const label = rendered === "dark" ? "Switch to light mode" : "Switch to dark mode";

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      onClick={handleToggle}
      aria-label={label}
      title={label}
      className="liquid-glass-pill h-9 w-9 rounded-full transition-transform hover:scale-105 active:scale-95"
    >
      {mounted && rendered === "dark" ? (
        <Sun className="h-4 w-4 text-amber-400" />
      ) : (
        <Moon className="h-4 w-4 text-slate-700 dark:text-slate-200" />
      )}
    </Button>
  );
}
