"use client";

import * as React from "react";

export type PerformanceOverride = "auto" | "high" | "low";
export type PerformanceTier = "high" | "low";
export type ConnectionSpeed = "fast" | "moderate" | "slow" | "unknown";

export interface WebGLSupportInfo {
  supported: boolean;
  version: 0 | 1 | 2;
  isSoftwareRenderer: boolean;
}

export interface DeviceCapabilities {
  isMobile: boolean;
  isTouch: boolean;
  isSmallViewport: boolean;
  webgl: WebGLSupportInfo;
  hardwareConcurrency: number | null;
  deviceMemory: number | null;
  prefersReducedMotion: boolean;
  saveData: boolean;
  effectiveType: string | null;
  connectionSpeed: ConnectionSpeed;
  override: PerformanceOverride;
  tier: PerformanceTier;
  shouldLoad3D: boolean;
  reason: string;
}

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
  downlink?: number;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

interface NavigatorWithHints extends Navigator {
  deviceMemory?: number;
  connection?: NetworkInformationLike;
  mozConnection?: NetworkInformationLike;
  webkitConnection?: NetworkInformationLike;
}

const OVERRIDE_STORAGE_KEY = "ieee_hub_3d_mode";
const OVERRIDE_CHANGE_EVENT = "ieee-hub:3d-mode-change";

const MOBILE_UA_REGEX =
  /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i;
const SOFTWARE_RENDERER_REGEX =
  /swiftshader|llvmpipe|software|mesa offscreen|microsoft basic render|subzero/i;

// Cached per-tab so we create at most one tiny probe canvas and release it immediately.
let cachedWebGLInfo: WebGLSupportInfo | null = null;

function getNetworkConnection(): NetworkInformationLike | null {
  if (typeof navigator === "undefined") return null;
  const nav = navigator as NavigatorWithHints;
  return nav.connection ?? nav.mozConnection ?? nav.webkitConnection ?? null;
}

function classifyConnectionSpeed(
  connection: NetworkInformationLike | null
): { speed: ConnectionSpeed; saveData: boolean; effectiveType: string | null } {
  if (!connection) {
    return { speed: "unknown", saveData: false, effectiveType: null };
  }

  const saveData = Boolean(connection.saveData);
  const effectiveType =
    typeof connection.effectiveType === "string"
      ? connection.effectiveType
      : null;
  const downlink =
    typeof connection.downlink === "number" ? connection.downlink : null;

  if (
    saveData ||
    effectiveType === "slow-2g" ||
    effectiveType === "2g" ||
    effectiveType === "3g" ||
    (downlink !== null && downlink > 0 && downlink < 1.5)
  ) {
    return { speed: "slow", saveData, effectiveType };
  }

  if (effectiveType === "4g" && (downlink === null || downlink >= 4)) {
    return { speed: "fast", saveData, effectiveType };
  }

  return { speed: "moderate", saveData, effectiveType };
}

export function detectWebGLSupport(): WebGLSupportInfo {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return { supported: false, version: 0, isSoftwareRenderer: false };
  }

  if (cachedWebGLInfo) {
    return cachedWebGLInfo;
  }

  try {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;

    let version: 0 | 1 | 2 = 0;
    let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null;

    const webgl2 = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      failIfMajorPerformanceCaveat: false,
      powerPreference: "default",
    }) as WebGL2RenderingContext | null;

    if (webgl2) {
      gl = webgl2;
      version = 2;
    } else {
      const webgl1 = (canvas.getContext("webgl", {
        alpha: true,
        antialias: false,
        failIfMajorPerformanceCaveat: false,
      }) ||
        canvas.getContext("experimental-webgl")) as WebGLRenderingContext | null;
      if (webgl1) {
        gl = webgl1;
        version = 1;
      }
    }

    if (!gl) {
      cachedWebGLInfo = { supported: false, version: 0, isSoftwareRenderer: false };
      return cachedWebGLInfo;
    }

    let isSoftwareRenderer = false;
    try {
      const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
      if (debugInfo) {
        const renderer = String(
          gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) ?? ""
        );
        isSoftwareRenderer = SOFTWARE_RENDERER_REGEX.test(renderer);
      }
    } catch {
      // Ignore restricted renderer queries (privacy browsers).
    }

    // Free the probe context immediately so we never consume an active WebGL slot.
    try {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      // Non-fatal.
    }

    cachedWebGLInfo = { supported: true, version, isSoftwareRenderer };
    return cachedWebGLInfo;
  } catch {
    cachedWebGLInfo = { supported: false, version: 0, isSoftwareRenderer: false };
    return cachedWebGLInfo;
  }
}

export function getPerformanceOverride(): PerformanceOverride {
  if (typeof window === "undefined") return "auto";
  try {
    const raw = window.localStorage.getItem(OVERRIDE_STORAGE_KEY);
    if (raw === "high" || raw === "low" || raw === "auto") {
      return raw;
    }
  } catch {
    // Ignore storage access errors (private browsing / strict policies).
  }
  return "auto";
}

export function setPerformanceOverride(mode: PerformanceOverride): void {
  if (typeof window === "undefined") return;
  try {
    if (mode === "auto") {
      window.localStorage.removeItem(OVERRIDE_STORAGE_KEY);
    } else {
      window.localStorage.setItem(OVERRIDE_STORAGE_KEY, mode);
    }
  } catch {
    // Ignore storage errors.
  }
  window.dispatchEvent(
    new CustomEvent<PerformanceOverride>(OVERRIDE_CHANGE_EVENT, { detail: mode })
  );
}

/**
 * Computes client-side device capabilities for adaptive 3D rendering.
 * Fast, non-blocking, and safe to call only in the browser.
 */
export function detectDeviceCapabilities(): DeviceCapabilities {
  if (typeof window === "undefined") {
    return {
      isMobile: false,
      isTouch: false,
      isSmallViewport: false,
      webgl: { supported: false, version: 0, isSoftwareRenderer: false },
      hardwareConcurrency: null,
      deviceMemory: null,
      prefersReducedMotion: false,
      saveData: false,
      effectiveType: null,
      connectionSpeed: "unknown",
      override: "auto",
      tier: "low",
      shouldLoad3D: false,
      reason: "Server render",
    };
  }

  const nav = navigator as NavigatorWithHints;
  const isSmallViewport = window.matchMedia("(max-width: 1023px)").matches;
  const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;
  const isTouch = (nav.maxTouchPoints ?? 0) > 0 && isCoarsePointer;
  const isMobileUA = MOBILE_UA_REGEX.test(nav.userAgent ?? "");
  const isMobile = isSmallViewport || isMobileUA || isTouch;

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  const hardwareConcurrency =
    typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency > 0
      ? nav.hardwareConcurrency
      : null;
  const deviceMemory =
    typeof nav.deviceMemory === "number" && nav.deviceMemory > 0
      ? nav.deviceMemory
      : null;

  const { speed: connectionSpeed, saveData, effectiveType } =
    classifyConnectionSpeed(getNetworkConnection());
  const webgl = detectWebGLSupport();
  const override = getPerformanceOverride();

  let shouldLoad3D = false;
  let reason = "Capable desktop device";

  if (override === "low") {
    shouldLoad3D = false;
    reason = "Forced low mode (override)";
  } else if (override === "high") {
    if (webgl.supported) {
      shouldLoad3D = true;
      reason = "Forced high mode (override)";
    } else {
      shouldLoad3D = false;
      reason = "WebGL unavailable (even in high mode)";
    }
  } else if (!webgl.supported) {
    reason = "WebGL unavailable";
  } else if (webgl.isSoftwareRenderer) {
    reason = "Software renderer detected";
  } else if (prefersReducedMotion) {
    reason = "Reduced motion preferred";
  } else if (isMobile) {
    reason = isSmallViewport
      ? "Compact / mobile viewport"
      : "Mobile or touch device";
  } else if (saveData || connectionSpeed === "slow") {
    reason = saveData ? "Data saver enabled" : "Slow network connection";
  } else if (hardwareConcurrency !== null && hardwareConcurrency < 4) {
    reason = `Low CPU thread count (${hardwareConcurrency})`;
  } else if (deviceMemory !== null && deviceMemory < 4) {
    reason = `Low device memory (${deviceMemory} GB)`;
  } else {
    shouldLoad3D = true;
    reason = "Desktop with WebGL and sufficient performance";
  }

  return {
    isMobile,
    isTouch,
    isSmallViewport,
    webgl,
    hardwareConcurrency,
    deviceMemory,
    prefersReducedMotion,
    saveData,
    effectiveType,
    connectionSpeed,
    override,
    tier: shouldLoad3D ? "high" : "low",
    shouldLoad3D,
    reason,
  };
}

/**
 * Reactive client-only hook that returns `null` during SSR/hydration
 * and resolves device capabilities immediately on mount without blocking paint.
 */
export function useDeviceCapabilities(): DeviceCapabilities | null {
  const [capabilities, setCapabilities] =
    React.useState<DeviceCapabilities | null>(null);

  React.useEffect(() => {
    const update = () => {
      setCapabilities(detectDeviceCapabilities());
    };

    update();

    const viewportMq = window.matchMedia("(max-width: 1023px)");
    const motionMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointerMq = window.matchMedia("(pointer: coarse)");
    const connection = getNetworkConnection();

    viewportMq.addEventListener("change", update);
    motionMq.addEventListener("change", update);
    pointerMq.addEventListener("change", update);
    connection?.addEventListener?.("change", update);
    window.addEventListener(OVERRIDE_CHANGE_EVENT, update);
    window.addEventListener("storage", update);

    return () => {
      viewportMq.removeEventListener("change", update);
      motionMq.removeEventListener("change", update);
      pointerMq.removeEventListener("change", update);
      connection?.removeEventListener?.("change", update);
      window.removeEventListener(OVERRIDE_CHANGE_EVENT, update);
      window.removeEventListener("storage", update);
    };
  }, []);

  return capabilities;
}
