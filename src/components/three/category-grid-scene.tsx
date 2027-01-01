"use client";

import * as React from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { cn } from "@/lib/utils";

function useIsDarkMode(): boolean {
  const [isDark, setIsDark] = React.useState(false);

  React.useEffect(() => {
    const check = () =>
      setIsDark(document.documentElement.classList.contains("dark"));
    check();
    const obs = new MutationObserver(check);
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => obs.disconnect();
  }, []);

  return isDark;
}

/** Pause WebGL rendering cleanly whenever the backdrop is outside the viewport. */
function useInViewport(ref: React.RefObject<Element | null>): boolean {
  const [inView, setInView] = React.useState(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setInView(entry.isIntersecting);
      },
      { rootMargin: "150px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);

  return inView;
}

class SceneErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

interface FloatingPolyProps {
  position: [number, number, number];
  color: string;
  geometry: "octa" | "ico" | "dodeca" | "torus" | "knot";
  speed: number;
  phase: number;
  scale: number;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  isDark: boolean;
}

function FloatingPoly({
  position,
  color,
  geometry,
  speed,
  phase,
  scale,
  pointerRef,
  isDark,
  reducedMotion,
  isMedium,
}: FloatingPolyProps & { reducedMotion: boolean; isMedium: boolean }) {
  const meshRef = React.useRef<THREE.Mesh>(null);

  useFrame((state, rawDelta) => {
    if (reducedMotion || !meshRef.current) return;
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.getElapsedTime();

    meshRef.current.rotation.x += dt * speed * 0.6;
    meshRef.current.rotation.y += dt * speed;

    const targetY =
      position[1] + Math.sin(t * 0.9 + phase) * 0.22 + pointerRef.current.y * 0.18;
    const targetX = position[0] + pointerRef.current.x * 0.22;

    // Frame-rate-independent damping eliminates pointer stair-stepping.
    meshRef.current.position.y = THREE.MathUtils.damp(
      meshRef.current.position.y,
      targetY,
      5.0,
      dt
    );
    meshRef.current.position.x = THREE.MathUtils.damp(
      meshRef.current.position.x,
      targetX,
      5.0,
      dt
    );
  });

  return (
    <mesh ref={meshRef} position={position} scale={scale}>
      {geometry === "octa" && <octahedronGeometry args={[0.62, 0]} />}
      {geometry === "ico" && <icosahedronGeometry args={[0.58, 0]} />}
      {geometry === "dodeca" && <dodecahedronGeometry args={[0.56, 0]} />}
      {geometry === "torus" && (
        <torusGeometry args={[0.45, 0.14, isMedium ? 8 : 12, isMedium ? 20 : 32]} />
      )}
      {geometry === "knot" && (
        <torusKnotGeometry args={[0.36, 0.11, isMedium ? 28 : 48, 8]} />
      )}
      <meshStandardMaterial
        color={color}
        wireframe
        transparent
        opacity={isDark ? 0.32 : 0.2}
        emissive={color}
        emissiveIntensity={isDark ? 0.35 : 0.08}
      />
    </mesh>
  );
}

function CategoryAmbientGroup({
  isDark,
  pointerRef,
  reducedMotion,
  quality,
}: {
  isDark: boolean;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  reducedMotion: boolean;
  quality: "high" | "medium";
}) {
  const isMedium = quality === "medium";
  const allShapes: Omit<FloatingPolyProps, "pointerRef" | "isDark">[] = [
    { position: [-5.1, 0.25, -0.8], color: isDark ? "#38bdf8" : "#00629B", geometry: "octa", speed: 0.34, phase: 0.0, scale: 1.05 },
    { position: [-2.55, -0.35, -1.2], color: isDark ? "#2dd4bf" : "#0f766e", geometry: "ico", speed: 0.28, phase: 1.3, scale: 0.95 },
    { position: [0.05, 0.35, -1.4], color: isDark ? "#fbbf24" : "#b45309", geometry: "dodeca", speed: 0.3, phase: 2.4, scale: 0.92 },
    { position: [2.65, -0.3, -1.1], color: isDark ? "#a78bfa" : "#6d28d9", geometry: "torus", speed: 0.36, phase: 3.5, scale: 0.96 },
    { position: [5.15, 0.2, -0.9], color: isDark ? "#fb7185" : "#be185d", geometry: "knot", speed: 0.26, phase: 4.8, scale: 0.9 },
  ];
  const shapes = isMedium ? [allShapes[0], allShapes[2], allShapes[3]] : allShapes;

  return (
    <>
      <ambientLight intensity={isDark ? 0.6 : 0.95} />
      <directionalLight position={[4, 6, 4]} intensity={isDark ? 0.8 : 1.0} />
      {shapes.map((shape, i) => (
        <FloatingPoly
          key={i}
          {...shape}
          pointerRef={pointerRef}
          isDark={isDark}
          reducedMotion={reducedMotion}
          isMedium={isMedium}
        />
      ))}
    </>
  );
}

export interface CategoryGridSceneProps {
  className?: string;
  /** Rendering quality tier supplied by Adaptive3D ("high" | "medium"). */
  quality?: "high" | "medium";
  /** Optional reduced-motion override supplied by Adaptive3D. */
  reducedMotionOverride?: boolean;
  /** Optional callback fired if the WebGL context is lost at runtime. */
  onContextLost?: () => void;
}

export default function CategoryGridScene({
  className,
  quality = "high",
  reducedMotionOverride,
  onContextLost,
}: CategoryGridSceneProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const inView = useInViewport(containerRef);
  const isDark = useIsDarkMode();
  const isMedium = quality === "medium";
  const [contextLost, setContextLost] = React.useState(false);
  const pointerRef = React.useRef({ x: 0, y: 0 });
  const reducedMotion = reducedMotionOverride ?? false;

  React.useEffect(() => {
    if (reducedMotion) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointerRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerRef.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [reducedMotion]);

  if (contextLost) return null;

  return (
    <SceneErrorBoundary fallback={null}>
      <div
        ref={containerRef}
        aria-hidden="true"
        className={cn(
          "pointer-events-none select-none overflow-hidden transform-gpu will-change-transform",
          className
        )}
      >
        <Canvas
          key={quality}
          camera={{ position: [0, 0, 5.2], fov: 46 }}
          dpr={isMedium ? [1, 1] : [1, 1.5]}
          frameloop={inView ? "always" : "never"}
          gl={{
            alpha: true,
            antialias: !isMedium,
            stencil: false,
            depth: true,
            powerPreference: isMedium ? "default" : "high-performance",
          }}
          className="h-full w-full"
          onCreated={({ gl }) => {
            gl.domElement.addEventListener(
              "webglcontextlost",
              (e) => {
                e.preventDefault();
                setContextLost(true);
                onContextLost?.();
              },
              { once: true }
            );
          }}
        >
          <CategoryAmbientGroup
            isDark={isDark}
            pointerRef={pointerRef}
            reducedMotion={reducedMotion}
            quality={quality}
          />
        </Canvas>
      </div>
    </SceneErrorBoundary>
  );
}
