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

function canUseWebGL(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
        canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false })
    );
  } catch {
    return false;
  }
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
}: FloatingPolyProps) {
  const meshRef = React.useRef<THREE.Mesh>(null);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.getElapsedTime();
    if (!meshRef.current) return;

    meshRef.current.rotation.x += dt * speed * 0.6;
    meshRef.current.rotation.y += dt * speed;
    meshRef.current.position.y =
      position[1] + Math.sin(t * 0.9 + phase) * 0.22 + pointerRef.current.y * 0.18;
    meshRef.current.position.x =
      position[0] + pointerRef.current.x * 0.22;
  });

  return (
    <mesh ref={meshRef} position={position} scale={scale}>
      {geometry === "octa" && <octahedronGeometry args={[0.62, 0]} />}
      {geometry === "ico" && <icosahedronGeometry args={[0.58, 0]} />}
      {geometry === "dodeca" && <dodecahedronGeometry args={[0.56, 0]} />}
      {geometry === "torus" && <torusGeometry args={[0.45, 0.14, 12, 32]} />}
      {geometry === "knot" && <torusKnotGeometry args={[0.36, 0.11, 48, 8]} />}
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
}: {
  isDark: boolean;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
}) {
  const shapes: Omit<FloatingPolyProps, "pointerRef" | "isDark">[] = [
    { position: [-5.1, 0.25, -0.8], color: isDark ? "#38bdf8" : "#00629B", geometry: "octa", speed: 0.34, phase: 0.0, scale: 1.05 },
    { position: [-2.55, -0.35, -1.2], color: isDark ? "#2dd4bf" : "#0f766e", geometry: "ico", speed: 0.28, phase: 1.3, scale: 0.95 },
    { position: [0.05, 0.35, -1.4], color: isDark ? "#fbbf24" : "#b45309", geometry: "dodeca", speed: 0.3, phase: 2.4, scale: 0.92 },
    { position: [2.65, -0.3, -1.1], color: isDark ? "#a78bfa" : "#6d28d9", geometry: "torus", speed: 0.36, phase: 3.5, scale: 0.96 },
    { position: [5.15, 0.2, -0.9], color: isDark ? "#fb7185" : "#be185d", geometry: "knot", speed: 0.26, phase: 4.8, scale: 0.9 },
  ];

  return (
    <>
      <ambientLight intensity={isDark ? 0.6 : 0.95} />
      <directionalLight position={[4, 6, 4]} intensity={isDark ? 0.8 : 1.0} />
      {shapes.map((shape, i) => (
        <FloatingPoly key={i} {...shape} pointerRef={pointerRef} isDark={isDark} />
      ))}
    </>
  );
}

export default function CategoryGridScene({ className }: { className?: string }) {
  const isDark = useIsDarkMode();
  const [supported, setSupported] = React.useState(false);
  const pointerRef = React.useRef({ x: 0, y: 0 });

  React.useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced && canUseWebGL()) {
      setSupported(true);
    }

    const onMove = (e: PointerEvent) => {
      pointerRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerRef.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  if (!supported) return null;

  return (
    <SceneErrorBoundary fallback={null}>
      <div
        aria-hidden="true"
        className={cn("pointer-events-none select-none overflow-hidden", className)}
      >
        <Canvas
          camera={{ position: [0, 0, 5.2], fov: 46 }}
          dpr={[1, 1.5]}
          gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
          className="h-full w-full"
        >
          <CategoryAmbientGroup isDark={isDark} pointerRef={pointerRef} />
        </Canvas>
      </div>
    </SceneErrorBoundary>
  );
}
