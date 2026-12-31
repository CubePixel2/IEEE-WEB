"use client";

import * as React from "react";
import {
  Activity,
  Cpu,
  Gauge,
  Monitor,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Wifi,
  Zap,
  ZapOff,
} from "lucide-react";
import { toast } from "sonner";
import {
  setPerformanceOverride,
  useDeviceCapabilities,
  type PerformanceOverride,
} from "@/lib/device-capabilities";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const MODE_OPTIONS: {
  id: PerformanceOverride;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: "auto",
    label: "Auto",
    description: "Score hardware, GPU, motion & FPS",
    icon: Gauge,
  },
  {
    id: "high",
    label: "High",
    description: "Full 3D scenes & max particles",
    icon: Zap,
  },
  {
    id: "medium",
    label: "Medium",
    description: "Simpler 3D & reduced particles",
    icon: SlidersHorizontal,
  },
  {
    id: "low",
    label: "Low",
    description: "Lightweight CSS & motion only",
    icon: ZapOff,
  },
];

export function PerformanceModeToggle({
  compact = false,
}: {
  compact?: boolean;
}) {
  const capabilities = useDeviceCapabilities();
  const activeMode = capabilities?.override ?? "auto";

  const handleChange = (mode: PerformanceOverride) => {
    setPerformanceOverride(mode);
    const label =
      mode === "auto"
        ? "Auto-detect"
        : mode === "high"
          ? "High (Full 3D)"
          : mode === "medium"
            ? "Medium (Balanced 3D)"
            : "Low (Lightweight)";
    toast.success(`Animation quality set to ${label}`);
  };

  const activeBadgeVariant =
    capabilities?.quality === "high"
      ? "success"
      : capabilities?.quality === "medium"
        ? "warning"
        : "secondary";

  const activeLabel =
    capabilities?.quality === "high"
      ? "High · Full 3D"
      : capabilities?.quality === "medium"
        ? "Medium · Balanced 3D"
        : "Low · Lightweight";

  return (
    <Card>
      <CardHeader className={cn("pb-4", compact && "pb-3")}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-primary" />
              Adaptive Animation Quality
            </CardTitle>
            <CardDescription>
              Local browser override for testing High, Medium, and Low quality tiers on the public site.
            </CardDescription>
          </div>
          {capabilities && (
            <div className="flex items-center gap-2">
              <Badge variant={activeBadgeVariant}>
                Active: {activeLabel}
              </Badge>
              {activeMode !== "auto" && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  onClick={() => handleChange("auto")}
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </Button>
              )}
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Mode Selector */}
        <div
          role="radiogroup"
          aria-label="Animation quality override"
          className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {MODE_OPTIONS.map((option) => {
            const Icon = option.icon;
            const isSelected = activeMode === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => handleChange(option.id)}
                className={cn(
                  "flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                  isSelected
                    ? "border-primary bg-primary/8 shadow-sm"
                    : "border-border bg-card hover:border-primary/40 hover:bg-muted/40"
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                    isSelected
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-foreground">
                    {option.label}
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-snug text-muted-foreground">
                    {option.description}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Live Client Diagnostics */}
        {!compact && capabilities && (
          <div className="rounded-xl border border-border bg-muted/25 p-3.5">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-foreground">
                Current Browser Signals (Score: {capabilities.score}/100)
              </span>
              <span className="text-muted-foreground">
                Decision: <strong className="text-foreground">{capabilities.reason}</strong>
              </span>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5 text-xs">
              <div className="flex items-center gap-2 rounded-lg border border-border/70 bg-card px-2.5 py-2">
                {capabilities.isMobile ? (
                  <Smartphone className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                ) : (
                  <Monitor className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                )}
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    Device
                  </p>
                  <p className="truncate font-medium text-foreground">
                    {capabilities.isMobile
                      ? capabilities.isTouch
                        ? "Mobile / Touch"
                        : "Compact Viewport"
                      : "Desktop"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-lg border border-border/70 bg-card px-2.5 py-2">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-primary" />
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    WebGL / GPU
                  </p>
                  <p className="truncate font-medium text-foreground">
                    {capabilities.webgl.supported
                      ? `GL${capabilities.webgl.version} · ${capabilities.webgl.gpuTier}${capabilities.webgl.isSoftwareRenderer ? " (SW)" : ""}`
                      : "Unavailable"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-lg border border-border/70 bg-card px-2.5 py-2">
                <Cpu className="h-3.5 w-3.5 shrink-0 text-violet-600 dark:text-violet-400" />
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    Hardware
                  </p>
                  <p className="truncate font-medium text-foreground">
                    {capabilities.hardwareConcurrency ?? "?"} cores
                    {capabilities.deviceMemory ? ` · ${capabilities.deviceMemory} GB` : ""}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-lg border border-border/70 bg-card px-2.5 py-2">
                <Activity className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    Benchmark
                  </p>
                  <p className="truncate font-medium text-foreground">
                    {capabilities.benchmark
                      ? `~${capabilities.benchmark.estimatedFps} fps · ${capabilities.benchmark.computeMs}ms`
                      : capabilities.isMobile
                        ? "Pending / skipped"
                        : "Skipped (Desktop)"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-lg border border-border/70 bg-card px-2.5 py-2">
                <Wifi className="h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    Network / Motion
                  </p>
                  <p className="truncate font-medium text-foreground">
                    {capabilities.effectiveType ?? capabilities.connectionSpeed}
                    {capabilities.saveData ? " (save)" : ""}
                    {capabilities.prefersReducedMotion ? " · reduced" : ""}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
