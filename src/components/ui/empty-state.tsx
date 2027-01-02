import * as React from "react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  actions?: React.ReactNode;
  iconClassName?: string;
  className?: string;
}

/**
 * Consistent Liquid Glass empty state card used across directories,
 * categories, saved lists, and notification panels.
 */
export function EmptyState({
  icon: Icon,
  title,
  description,
  actions,
  iconClassName,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "liquid-glass-card rounded-3xl border border-dashed border-border/90 px-6 py-12 text-center sm:px-10 sm:py-14",
        className
      )}
    >
      <div
        className={cn(
          "mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary",
          iconClassName
        )}
      >
        <Icon className="h-7 w-7" aria-hidden="true" />
      </div>
      <h2 className="mt-4 font-display text-xl font-bold tracking-tight text-foreground">
        {title}
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>
      {actions && (
        <div className="mt-6 flex flex-col items-center justify-center gap-2.5 sm:flex-row sm:flex-wrap">
          {actions}
        </div>
      )}
    </div>
  );
}
