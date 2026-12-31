"use client";

import * as React from "react";

export type QualityLevel = "high" | "medium" | "low";
export type PerformanceOverride = "auto" | QualityLevel;
export type ConnectionSpeed = "fast" | "moderate" | "slow" | "unknown";

export interface WebGLSupportInfo {
  supported: boolean;
  version: 0 | 1 | 2;
  isSoftwareRenderer: boolean;
  gpuTier: "high" | "medium" | "low" | "unknown";
}

export interface BenchmarkResult {
  estimatedFps: number;
  computeMs: number;
  sampledAt: number;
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
  benchmark: BenchmarkResult | null;
  score: number;
  override: PerformanceOverride;
  quality: QualityLevel;
  /** Kept for backwards compatibility — mirrors `quality === "low" ? "low" : "high"`. */
  tier: "high" | "low";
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
const BENCHMARK_STORAGE_KEY = "ieee_hub_perf_bench_v1";
const BENCHMARK_READY_EVENT = "ieee-hub:perf-bench-ready";

const MOBILE_UA_REGEX =
  /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i;
const APPLE_MOBILE_UA_REGEX = /iPhone|iPad|iPod/i;
const SOFTWARE_RENDERER_REGEX =
  /swiftshader|llvmpipe|software|mesa offscreen|microsoft basic render|subzero/i;

// Private GPU tier heuristics (never surfaced as raw renderer strings in public UI).
const HIGH_END_GPU_REGEX =
  /adreno\s*(?:\(tm\)\s*)?[78]\d{2}|immortalis|mali-g71[05]|mali-g72\d|mali-g78|mali-g615|xclipse/i;
const MID_RANGE_GPU_REGEX =
  /adreno\s*(?:\(tm\)\s*)?6\d{2}|mali-g68|mali-g76|mali-g77|mali-g57|mali-g52/i;
const LOW_END_GPU_REGEX =
  /adreno\s*(?:\(tm\)\s*)?[345]\d{2}|mali-g51|mali-t\d|mali-4\d|powervr\s*(?:ge8|sgx)/i;

// Cached per-tab so we probe WebGL and run the micro-benchmark at most once.
let cachedWebGLInfo: WebGLSupportInfo | null = null;
let cachedBenchmark: BenchmarkResult | null = null;
let benchmarkPromise: Promise<BenchmarkResult | null> | null = null;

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

function classifyGpuTier(renderer: string, isAppleMobile: boolean): WebGLSupportInfo["gpuTier"] {
  if (!renderer) return "unknown";
  if (SOFTWARE_RENDERER_REGEX.test(renderer)) return "low";
  if (HIGH_END_GPU_REGEX.test(renderer)) return "high";
  if (/apple\s*gpu/i.test(renderer)) {
    if (!isAppleMobile) return "high";
    const maxDim = Math.max(window.screen?.width ?? 0, window.screen?.height ?? 0);
    const dpr = window.devicePixelRatio ?? 1;
    // Modern high-DPI iPhones/iPads (iPhone X/11 Pro/12+ era) easily handle full 3D.
    return dpr >= 3 || maxDim >= 844 ? "high" : "medium";
  }
  if (MID_RANGE_GPU_REGEX.test(renderer)) return "medium";
  if (LOW_END_GPU_REGEX.test(renderer)) return "low";
  return "unknown";
}

export function detectWebGLSupport(): WebGLSupportInfo {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return {
      supported: false,
      version: 0,
      isSoftwareRenderer: false,
      gpuTier: "unknown",
    };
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
      cachedWebGLInfo = {
        supported: false,
        version: 0,
        isSoftwareRenderer: false,
        gpuTier: "unknown",
      };
      return cachedWebGLInfo;
    }

    let isSoftwareRenderer = false;
    let gpuTier: WebGLSupportInfo["gpuTier"] = "unknown";
    const isAppleMobile = APPLE_MOBILE_UA_REGEX.test(navigator.userAgent ?? "");

    try {
      const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
      if (debugInfo) {
        const renderer = String(
          gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) ?? ""
        );
        isSoftwareRenderer = SOFTWARE_RENDERER_REGEX.test(renderer);
        gpuTier = classifyGpuTier(renderer, isAppleMobile);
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

    cachedWebGLInfo = { supported: true, version, isSoftwareRenderer, gpuTier };
    return cachedWebGLInfo;
  } catch {
    cachedWebGLInfo = {
      supported: false,
      version: 0,
      isSoftwareRenderer: false,
      gpuTier: "unknown",
    };
    return cachedWebGLInfo;
  }
}

function readCachedBenchmark(): BenchmarkResult | null {
  if (cachedBenchmark) return cachedBenchmark;
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(BENCHMARK_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<BenchmarkResult>;
    if (
      typeof parsed.estimatedFps === "number" &&
      typeof parsed.computeMs === "number" &&
      typeof parsed.sampledAt === "number"
    ) {
      cachedBenchmark = {
        estimatedFps: parsed.estimatedFps,
        computeMs: parsed.computeMs,
        sampledAt: parsed.sampledAt,
      };
      return cachedBenchmark;
    }
  } catch {
    // Ignore storage errors.
  }
  return null;
}

/**
 * Lightweight, non-blocking micro-benchmark (runs once per tab session via rAF):
 * measures a tiny matrix/trig loop duration and 5 animation frame deltas.
 */
export function runPerformanceBenchmark(): Promise<BenchmarkResult | null> {
  if (typeof window === "undefined" || typeof performance === "undefined") {
    return Promise.resolve(null);
  }
  const existing = readCachedBenchmark();
  if (existing) return Promise.resolve(existing);
  if (benchmarkPromise) return benchmarkPromise;

  benchmarkPromise = new Promise<BenchmarkResult | null>((resolve) => {
    const startCompute = performance.now();
    let acc = 0;
    for (let i = 0; i < 65000; i++) {
      acc += Math.sin(i * 0.017) * Math.cos(i * 0.013);
    }
    const computeMs = Math.max(0.1, Number((performance.now() - startCompute).toFixed(2)));
    // Prevent dead-code elimination by checking acc harmlessly.
    if (Number.isNaN(acc)) {
      resolve(null);
      return;
    }

    const deltas: number[] = [];
    let lastTime = 0;
    let frames = 0;
    const targetFrames = 5;
    let finished = false;

    const finish = (fps: number) => {
      if (finished) return;
      finished = true;
      const result: BenchmarkResult = {
        estimatedFps: Math.max(1, Math.min(120, Math.round(fps))),
        computeMs,
        sampledAt: Date.now(),
      };
      cachedBenchmark = result;
      try {
        window.sessionStorage.setItem(BENCHMARK_STORAGE_KEY, JSON.stringify(result));
      } catch {
        // Ignore storage errors.
      }
      window.dispatchEvent(new CustomEvent(BENCHMARK_READY_EVENT));
      resolve(result);
    };

    // Guard against backgrounded tabs where rAF pauses.
    const timeoutId = window.setTimeout(() => {
      finish(60);
    }, 900);

    const step = (now: number) => {
      if (finished) return;
      if (lastTime > 0) {
        const dt = now - lastTime;
        if (dt > 0 && dt < 250) {
          deltas.push(dt);
        }
      }
      lastTime = now;
      frames += 1;

      if (frames >= targetFrames || deltas.length >= targetFrames - 1) {
        window.clearTimeout(timeoutId);
        const avgDt =
          deltas.length > 0
            ? deltas.reduce((sum, d) => sum + d, 0) / deltas.length
            : 16.67;
        finish(1000 / Math.max(8, avgDt));
        return;
      }

      window.requestAnimationFrame(step);
    };

    window.requestAnimationFrame(step);
  });

  return benchmarkPromise;
}

export function getPerformanceOverride(): PerformanceOverride {
  if (typeof window === "undefined") return "auto";
  try {
    const raw = window.localStorage.getItem(OVERRIDE_STORAGE_KEY);
    if (raw === "high" || raw === "medium" || raw === "low" || raw === "auto") {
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

function scoreMobileDevice(params: {
  deviceMemory: number | null;
  hardwareConcurrency: number | null;
  webgl: WebGLSupportInfo;
  effectiveType: string | null;
  benchmark: BenchmarkResult | null;
  isAppleMobile: boolean;
}): { score: number; detail: string } {
  const {
    deviceMemory,
    hardwareConcurrency,
    webgl,
    effectiveType,
    benchmark,
    isAppleMobile,
  } = params;

  let score = 0;

  // 1. Device memory (Chromium Android / modern browsers)
  if (deviceMemory !== null) {
    if (deviceMemory >= 8) score += 30;
    else if (deviceMemory >= 6) score += 18;
    else if (deviceMemory >= 4) score += 10;
    else score -= 20;
  }

  // 2. CPU hardware concurrency
  if (hardwareConcurrency !== null) {
    if (hardwareConcurrency >= 8) score += 25;
    else if (hardwareConcurrency >= 6) score += 18;
    else if (hardwareConcurrency >= 4) score += 8;
    else score -= 20;
  } else if (isAppleMobile) {
    // iOS Safari may omit or throttle concurrency hints.
    score += 10;
  }

  // 3. GPU tier heuristic
  if (webgl.gpuTier === "high") score += 25;
  else if (webgl.gpuTier === "medium") score += 8;
  else if (webgl.gpuTier === "low") score -= 20;

  // 4. WebGL version capability
  if (webgl.version === 2) score += 10;
  else if (webgl.version === 1) score += 4;

  // 5. Screen / DPR fallback for modern Apple mobile when memory API is absent
  if (isAppleMobile && deviceMemory === null) {
    const dpr = window.devicePixelRatio ?? 1;
    const maxDim = Math.max(window.screen?.width ?? 0, window.screen?.height ?? 0);
    if (dpr >= 3 || maxDim >= 844) {
      score += 14;
    }
  }

  // 6. Micro-benchmark adjustment (measured FPS & compute speed)
  if (benchmark) {
    if (benchmark.estimatedFps >= 52 && benchmark.computeMs <= 10) {
      score += 20;
    } else if (benchmark.estimatedFps >= 36 && benchmark.computeMs <= 20) {
      score += 8;
    } else if (benchmark.estimatedFps < 30 || benchmark.computeMs > 30) {
      score -= 25;
    }
  } else if (deviceMemory === null && hardwareConcurrency === null && webgl.gpuTier === "unknown") {
    // Neutral starting point while background benchmark resolves on unknown devices.
    score += 42;
  }

  // 7. Gentle penalty on slow 3G connections to keep loading snappy.
  if (effectiveType === "3g") {
    score -= 15;
  }

  const clamped = Math.max(0, Math.min(100, score));
  const detail = benchmark
    ? `score ${clamped}/100 · ~${benchmark.estimatedFps} fps`
    : `score ${clamped}/100`;

  return { score: clamped, detail };
}

/**
 * Computes client-side device capabilities & 3-tier animation quality level.
 * Fast, non-blocking, and safe to call only in the browser.
 */
export function detectDeviceCapabilities(): DeviceCapabilities {
  if (typeof window === "undefined") {
    return {
      isMobile: false,
      isTouch: false,
      isSmallViewport: false,
      webgl: {
        supported: false,
        version: 0,
        isSoftwareRenderer: false,
        gpuTier: "unknown",
      },
      hardwareConcurrency: null,
      deviceMemory: null,
      prefersReducedMotion: false,
      saveData: false,
      effectiveType: null,
      connectionSpeed: "unknown",
      benchmark: null,
      score: 0,
      override: "auto",
      quality: "low",
      tier: "low",
      shouldLoad3D: false,
      reason: "Server render",
    };
  }

  const nav = navigator as NavigatorWithHints;
  const ua = nav.userAgent ?? "";
  const isSmallViewport = window.matchMedia("(max-width: 1023px)").matches;
  const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;
  const isTouch = (nav.maxTouchPoints ?? 0) > 0 && isCoarsePointer;
  const isMobileUA = MOBILE_UA_REGEX.test(ua);
  const isAppleMobile = APPLE_MOBILE_UA_REGEX.test(ua);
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
  const benchmark = readCachedBenchmark();
  const override = getPerformanceOverride();

  let quality: QualityLevel = "low";
  let score = 100;
  let reason = "Desktop — full quality";

  if (override === "low") {
    quality = "low";
    score = 0;
    reason = "Forced low mode (override)";
  } else if (override === "medium") {
    if (webgl.supported) {
      quality = "medium";
      score = 55;
      reason = "Forced medium mode (override)";
    } else {
      quality = "low";
      score = 0;
      reason = "WebGL unavailable (even in medium mode)";
    }
  } else if (override === "high") {
    if (webgl.supported) {
      quality = "high";
      score = 100;
      reason = "Forced high mode (override)";
    } else {
      quality = "low";
      score = 0;
      reason = "WebGL unavailable (even in high mode)";
    }
  } else if (prefersReducedMotion) {
    quality = "low";
    score = 0;
    reason = "Reduced motion preferred";
  } else if (!webgl.supported) {
    quality = "low";
    score = 0;
    reason = "WebGL unavailable";
  } else if (webgl.isSoftwareRenderer) {
    quality = "low";
    score = 10;
    reason = "Software renderer detected";
  } else if (!isMobile) {
    // Strictly preserve full animation quality on Desktop.
    quality = "high";
    score = 100;
    reason = "Desktop — full quality";
  } else if (saveData || effectiveType === "slow-2g" || effectiveType === "2g") {
    quality = "low";
    score = 15;
    reason = saveData ? "Data saver enabled" : "Very slow network";
  } else {
    const mobileScore = scoreMobileDevice({
      deviceMemory,
      hardwareConcurrency,
      webgl,
      effectiveType,
      benchmark,
      isAppleMobile,
    });
    score = mobileScore.score;

    if (score >= 70) {
      quality = "high";
      reason = `High-end mobile (${mobileScore.detail})`;
    } else if (score >= 38) {
      quality = "medium";
      reason = `Mid-range mobile (${mobileScore.detail})`;
    } else {
      quality = "low";
      reason = `Low-end mobile (${mobileScore.detail})`;
    }
  }

  const shouldLoad3D = quality !== "low";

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
    benchmark,
    score,
    override,
    quality,
    tier: shouldLoad3D ? "high" : "low",
    shouldLoad3D,
    reason,
  };
}

/**
 * Reactive client-only hook that returns `null` during SSR/hydration,
 * resolves an immediate quality tier on mount, and (for auto-mode mobile devices)
 * refines it non-blockingly via a cached micro-benchmark.
 */
export function useDeviceCapabilities(): DeviceCapabilities | null {
  const [capabilities, setCapabilities] =
    React.useState<DeviceCapabilities | null>(null);

  React.useEffect(() => {
    const update = () => {
      const next = detectDeviceCapabilities();
      setCapabilities((prev) => {
        if (
          prev &&
          prev.quality === next.quality &&
          prev.override === next.override &&
          prev.score === next.score &&
          prev.reason === next.reason &&
          prev.isMobile === next.isMobile &&
          prev.prefersReducedMotion === next.prefersReducedMotion
        ) {
          return prev;
        }
        return next;
      });
      document.documentElement.dataset.animationQuality = next.quality;
      return next;
    };

    const initial = update();

    // Run lightweight benchmark only on mobile in auto mode when WebGL works.
    let cancelBenchTimer: number | undefined;
    if (
      initial.isMobile &&
      initial.override === "auto" &&
      initial.webgl.supported &&
      !initial.webgl.isSoftwareRenderer &&
      !initial.prefersReducedMotion &&
      !initial.benchmark
    ) {
      cancelBenchTimer = window.setTimeout(() => {
        void runPerformanceBenchmark();
      }, 150);
    }

    const viewportMq = window.matchMedia("(max-width: 1023px)");
    const motionMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointerMq = window.matchMedia("(pointer: coarse)");
    const connection = getNetworkConnection();

    const handleChange = () => {
      update();
    };

    viewportMq.addEventListener("change", handleChange);
    motionMq.addEventListener("change", handleChange);
    pointerMq.addEventListener("change", handleChange);
    connection?.addEventListener?.("change", handleChange);
    window.addEventListener(OVERRIDE_CHANGE_EVENT, handleChange);
    window.addEventListener(BENCHMARK_READY_EVENT, handleChange);
    window.addEventListener("storage", handleChange);

    return () => {
      if (cancelBenchTimer !== undefined) {
        window.clearTimeout(cancelBenchTimer);
      }
      viewportMq.removeEventListener("change", handleChange);
      motionMq.removeEventListener("change", handleChange);
      pointerMq.removeEventListener("change", handleChange);
      connection?.removeEventListener?.("change", handleChange);
      window.removeEventListener(OVERRIDE_CHANGE_EVENT, handleChange);
      window.removeEventListener(BENCHMARK_READY_EVENT, handleChange);
      window.removeEventListener("storage", handleChange);
    };
  }, []);

  return capabilities;
}
