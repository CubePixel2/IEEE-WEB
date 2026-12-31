"use client";

import * as React from "react";
import {
  useDeviceCapabilities,
  type DeviceCapabilities,
} from "@/lib/device-capabilities";
import { cn } from "@/lib/utils";

type LazyLoader<P extends object> = () => Promise<{
  default: React.ComponentType<P>;
}>;

// Cache React.lazy wrappers by loader reference so re-renders never re-suspend.
const lazyCache = new WeakMap<
  object,
  React.LazyExoticComponent<React.ComponentType<Record<string, unknown>>>
>();

function getLazyComponent<P extends object>(
  loader: LazyLoader<P>
): React.LazyExoticComponent<React.ComponentType<P>> {
  const existing = lazyCache.get(loader);
  if (existing) {
    return existing as unknown as React.LazyExoticComponent<
      React.ComponentType<P>
    >;
  }
  const created = React.lazy(loader);
  lazyCache.set(
    loader,
    created as unknown as React.LazyExoticComponent<
      React.ComponentType<Record<string, unknown>>
    >
  );
  return created;
}

interface BoundaryState {
  hasError: boolean;
}

class Adaptive3DErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  BoundaryState
> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  override render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export function Default3DSkeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex h-full w-full items-center justify-center overflow-hidden select-none",
        className
      )}
    >
      <div className="relative h-52 w-52 sm:h-64 sm:w-64">
        <div className="absolute inset-0 animate-pulse rounded-full bg-gradient-to-tr from-[#00629B]/18 via-sky-400/14 to-emerald-400/18 blur-2xl" />
        <div className="absolute inset-6 animate-pulse rounded-full border border-[#00629B]/20 dark:border-sky-400/20" />
        <div className="absolute inset-12 animate-pulse rounded-full border border-dashed border-emerald-500/20 dark:border-emerald-400/20" />
      </div>
    </div>
  );
}

export interface Adaptive3DProps<P extends object = Record<string, never>> {
  /**
   * Dynamic import factory for the heavy 3D component (module-level reference recommended).
   * Only invoked when the device is deemed capable of running 3D smoothly.
   */
  loader: LazyLoader<P>;
  /** Props forwarded to the loaded 3D component. */
  componentProps?: P;
  /** Lightweight fallback (CSS / Framer Motion / static graphic) for mobile or low-end devices. */
  fallback: React.ReactNode;
  /** Optional skeleton shown briefly while detecting capabilities or fetching the 3D chunk. */
  skeleton?: React.ReactNode;
  /** Wrapper class applied when rendering the 3D container or skeleton. */
  className?: string;
  /** Optional callback fired once capabilities resolve on the client. */
  onDecision?: (capabilities: DeviceCapabilities) => void;
}

/**
 * Smart wrapper that dynamically imports heavy Three.js / React Three Fiber scenes
 * strictly on capable desktop devices (or when manually forced in Dev/Admin tools).
 * Mobile, low-end, slow-network, and reduced-motion users receive the lightweight
 * fallback immediately without downloading the 3D bundle.
 */
export function Adaptive3D<P extends object = Record<string, never>>({
  loader,
  componentProps,
  fallback,
  skeleton,
  className,
  onDecision,
}: Adaptive3DProps<P>) {
  const capabilities = useDeviceCapabilities();
  const [contextLost, setContextLost] = React.useState(false);

  React.useEffect(() => {
    if (capabilities && onDecision) {
      onDecision(capabilities);
    }
  }, [capabilities, onDecision]);

  // Reset runtime fallback state if user switches mode back to high/auto.
  React.useEffect(() => {
    if (capabilities?.override === "high" || capabilities?.override === "auto") {
      setContextLost(false);
    }
  }, [capabilities?.override]);

  const LazyScene = React.useMemo(() => getLazyComponent(loader), [loader]);
  const loadingView = skeleton ?? <Default3DSkeleton className={className} />;

  // Client-only detection hasn't resolved yet (keeps SSR markup hydration-safe).
  if (capabilities === null) {
    return <div className={cn("relative h-full w-full", className)}>{loadingView}</div>;
  }

  // Device cannot smoothly run 3D (or low mode / reduced motion active): never call loader().
  if (!capabilities.shouldLoad3D || contextLost) {
    return <div className={cn("relative h-full w-full", className)}>{fallback}</div>;
  }

  const forwardedProps = {
    ...(componentProps ?? ({} as P)),
    quality: capabilities.quality === "medium" ? "medium" : "high",
    reducedMotionOverride:
      capabilities.override === "high" || capabilities.override === "medium"
        ? false
        : capabilities.prefersReducedMotion,
    onContextLost: () => setContextLost(true),
  } as P;

  return (
    <Adaptive3DErrorBoundary fallback={<div className={cn("relative h-full w-full", className)}>{fallback}</div>}>
      <div className={cn("relative h-full w-full", className)}>
        <React.Suspense fallback={loadingView}>
          <LazyScene {...forwardedProps} />
        </React.Suspense>
      </div>
    </Adaptive3DErrorBoundary>
  );
}

export default Adaptive3D;
