"use client";

import * as React from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { cn } from "@/lib/utils";

interface ScenePalette {
  coreWire: string;
  coreFill: string;
  coreEmissive: string;
  ringPrimary: string;
  ringSecondary: string;
  nodePrimary: string;
  nodeAccent: string;
  linkColor: string;
  linkOpacity: number;
}

function getPalette(isDark: boolean): ScenePalette {
  if (isDark) {
    return {
      coreWire: "#38bdf8",
      coreFill: "#00629B",
      coreEmissive: "#0ea5e9",
      ringPrimary: "#38bdf8",
      ringSecondary: "#10b981",
      nodePrimary: "#7dd3fc",
      nodeAccent: "#34d399",
      linkColor: "#38bdf8",
      linkOpacity: 0.24,
    };
  }
  return {
    coreWire: "#00629B",
    coreFill: "#0284c7",
    coreEmissive: "#38bdf8",
    ringPrimary: "#00629B",
    ringSecondary: "#059669",
    nodePrimary: "#00629B",
    nodeAccent: "#059669",
    linkColor: "#00629B",
    linkOpacity: 0.18,
  };
}

function useIsDarkMode(): boolean {
  const [isDark, setIsDark] = React.useState(false);

  React.useEffect(() => {
    const check = () => {
      setIsDark(document.documentElement.classList.contains("dark"));
    };
    check();
    const observer = new MutationObserver(check);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, []);

  return isDark;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = React.useState(false);

  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  return reduced;
}

function isWebGLSupported(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("experimental-webgl");
    return Boolean(gl);
  } catch {
    return false;
  }
}

interface NetworkNodeData {
  position: [number, number, number];
  radius: number;
  isAccent: boolean;
  phase: number;
}

function buildConstellation(count = 16, shellRadius = 2.05) {
  const nodes: NetworkNodeData[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    const r = shellRadius + ((i % 3) - 1) * 0.22;

    nodes.push({
      position: [Math.cos(theta) * radiusAtY * r, y * r * 0.92, Math.sin(theta) * radiusAtY * r],
      radius: i % 4 === 0 ? 0.085 : 0.055,
      isAccent: i % 3 === 0,
      phase: i * 0.7,
    });
  }

  // Connect nearby nodes subtly to evoke Kerala's connected IEEE network
  const positions: number[] = [];
  const maxDist = 2.15;
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i].position;
      const b = nodes[j].position;
      const dx = a[0] - b[0];
      const dy = a[1] - b[1];
      const dz = a[2] - b[2];
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (dist < maxDist) {
        positions.push(a[0], a[1], a[2], b[0], b[1], b[2]);
      }
    }
  }

  // Also link a handful of nodes straight into the central crystal hub
  for (let i = 0; i < nodes.length; i += 4) {
    const a = nodes[i].position;
    positions.push(0, 0, 0, a[0], a[1], a[2]);
  }

  const lineGeometry = new THREE.BufferGeometry();
  lineGeometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));

  return { nodes, lineGeometry };
}

interface NetworkCoreProps {
  palette: ScenePalette;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  reducedMotion: boolean;
}

function AmbientStarfield({ palette, reducedMotion }: { palette: ScenePalette; reducedMotion: boolean }) {
  const pointsRef = React.useRef<THREE.Points>(null);

  const geometry = React.useMemo(() => {
    const count = 140;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      // Deterministic pseudo-random distribution spanning wide across the hero
      const seed = (i + 1) * 12.9898;
      const rx = Math.sin(seed * 78.233) * 43758.5453;
      const ry = Math.sin(seed * 31.415) * 28473.1234;
      const rz = Math.sin(seed * 54.321) * 19283.4567;
      positions[i * 3] = ((rx - Math.floor(rx)) - 0.5) * 14;
      positions[i * 3 + 1] = ((ry - Math.floor(ry)) - 0.5) * 8;
      positions[i * 3 + 2] = ((rz - Math.floor(rz)) - 0.5) * 6 - 1.5;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  React.useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  useFrame((state, rawDelta) => {
    if (reducedMotion || !pointsRef.current) return;
    const dt = Math.min(rawDelta, 0.05);
    pointsRef.current.rotation.y += dt * 0.018;
    pointsRef.current.rotation.x = Math.sin(state.clock.getElapsedTime() * 0.14) * 0.04;
  });

  return (
    <points ref={pointsRef} geometry={geometry}>
      <pointsMaterial
        size={0.055}
        color={palette.nodePrimary}
        transparent
        opacity={0.55}
        sizeAttenuation
      />
    </points>
  );
}

function IeeeNetworkCore({ palette, pointerRef, reducedMotion }: NetworkCoreProps) {
  const rootRef = React.useRef<THREE.Group>(null);
  const outerWireRef = React.useRef<THREE.Mesh>(null);
  const innerCoreRef = React.useRef<THREE.Mesh>(null);
  const ringOneRef = React.useRef<THREE.Group>(null);
  const ringTwoRef = React.useRef<THREE.Group>(null);
  const constellationRef = React.useRef<THREE.Group>(null);

  const { nodes, lineGeometry } = React.useMemo(() => buildConstellation(16, 2.05), []);

  React.useEffect(() => {
    return () => {
      lineGeometry.dispose();
    };
  }, [lineGeometry]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.getElapsedTime();

    if (rootRef.current) {
      // Gentle pointer parallax lerped smoothly
      const targetRotY = pointerRef.current.x * 0.38;
      const targetRotX = pointerRef.current.y * 0.24;
      rootRef.current.rotation.y = THREE.MathUtils.lerp(
        rootRef.current.rotation.y,
        targetRotY,
        0.055
      );
      rootRef.current.rotation.x = THREE.MathUtils.lerp(
        rootRef.current.rotation.x,
        targetRotX,
        0.055
      );
      if (!reducedMotion) {
        rootRef.current.position.y = Math.sin(t * 0.7) * 0.08;
      }
    }

    if (reducedMotion) return;

    if (outerWireRef.current) {
      outerWireRef.current.rotation.y += delta * 0.18;
      outerWireRef.current.rotation.x += delta * 0.08;
    }

    if (innerCoreRef.current) {
      innerCoreRef.current.rotation.y -= delta * 0.25;
      innerCoreRef.current.rotation.z += delta * 0.12;
      const pulse = 1 + Math.sin(t * 1.9) * 0.055;
      innerCoreRef.current.scale.setScalar(pulse);
    }

    if (ringOneRef.current) {
      ringOneRef.current.rotation.z += delta * 0.28;
    }

    if (ringTwoRef.current) {
      ringTwoRef.current.rotation.z -= delta * 0.21;
    }

    if (constellationRef.current) {
      constellationRef.current.rotation.y += delta * 0.075;
      constellationRef.current.rotation.x = Math.sin(t * 0.35) * 0.08;
    }
  });

  return (
    <group>
      <AmbientStarfield palette={palette} reducedMotion={reducedMotion} />
      <group ref={rootRef} scale={1.12}>
      {/* Central wireframe geodesic icosahedron crystal */}
      <mesh ref={outerWireRef}>
        <icosahedronGeometry args={[1.08, 1]} />
        <meshStandardMaterial
          color={palette.coreWire}
          emissive={palette.coreEmissive}
          emissiveIntensity={0.65}
          wireframe
          transparent
          opacity={0.78}
        />
      </mesh>

      {/* Translucent luminous inner crystal core */}
      <mesh ref={innerCoreRef}>
        <icosahedronGeometry args={[0.64, 0]} />
        <meshPhysicalMaterial
          color={palette.coreFill}
          emissive={palette.coreEmissive}
          emissiveIntensity={0.45}
          roughness={0.18}
          metalness={0.25}
          transmission={0.35}
          transparent
          opacity={0.58}
        />
      </mesh>

      {/* Orbital Energy Ring 1 — Electric Cyan */}
      <group rotation={[Math.PI * 0.36, Math.PI * 0.18, 0]}>
        <group ref={ringOneRef}>
          <mesh>
            <torusGeometry args={[1.62, 0.018, 16, 128]} />
            <meshStandardMaterial
              color={palette.ringPrimary}
              emissive={palette.ringPrimary}
              emissiveIntensity={0.85}
              transparent
              opacity={0.75}
            />
          </mesh>
          {/* Traveling node bead */}
          <mesh position={[1.62, 0, 0]}>
            <sphereGeometry args={[0.075, 16, 16]} />
            <meshStandardMaterial
              color={palette.ringPrimary}
              emissive={palette.ringPrimary}
              emissiveIntensity={1.6}
            />
          </mesh>
          <mesh position={[-1.62, 0, 0]}>
            <sphereGeometry args={[0.048, 16, 16]} />
            <meshStandardMaterial
              color={palette.nodePrimary}
              emissive={palette.ringPrimary}
              emissiveIntensity={1.2}
            />
          </mesh>
        </group>
      </group>

      {/* Orbital Energy Ring 2 — PES Emerald */}
      <group rotation={[-Math.PI * 0.32, Math.PI * 0.44, Math.PI * 0.15]}>
        <group ref={ringTwoRef}>
          <mesh>
            <torusGeometry args={[1.92, 0.015, 16, 128]} />
            <meshStandardMaterial
              color={palette.ringSecondary}
              emissive={palette.ringSecondary}
              emissiveIntensity={0.8}
              transparent
              opacity={0.68}
            />
          </mesh>
          {/* Traveling PES emerald node bead */}
          <mesh position={[0, 1.92, 0]}>
            <sphereGeometry args={[0.07, 16, 16]} />
            <meshStandardMaterial
              color={palette.nodeAccent}
              emissive={palette.ringSecondary}
              emissiveIntensity={1.5}
            />
          </mesh>
        </group>
      </group>

      {/* Orbital Energy Ring 3 — Deep IEEE Blue halo */}
      <group rotation={[Math.PI * 0.52, -Math.PI * 0.25, Math.PI * 0.08]}>
        <mesh>
          <torusGeometry args={[2.28, 0.01, 12, 128]} />
          <meshStandardMaterial
            color={palette.coreWire}
            emissive={palette.coreEmissive}
            emissiveIntensity={0.45}
            transparent
            opacity={0.38}
          />
        </mesh>
      </group>

      {/* Constellation of orbiting network nodes & subtle connecting edges */}
      <group ref={constellationRef}>
        <lineSegments geometry={lineGeometry}>
          <lineBasicMaterial
            color={palette.linkColor}
            transparent
            opacity={palette.linkOpacity}
          />
        </lineSegments>

        {nodes.map((node, i) => (
          <mesh key={i} position={node.position}>
            <sphereGeometry args={[node.radius, 12, 12]} />
            <meshStandardMaterial
              color={node.isAccent ? palette.nodeAccent : palette.nodePrimary}
              emissive={node.isAccent ? palette.ringSecondary : palette.ringPrimary}
              emissiveIntensity={node.isAccent ? 1.0 : 0.75}
              roughness={0.25}
              metalness={0.3}
            />
          </mesh>
        ))}
      </group>
      </group>
    </group>
  );
}

/**
 * Pure-CSS geometric glowing orb fallback for devices without WebGL or on render error.
 */
const MOBILE_STARS = [
  { top: "14%", left: "16%", delay: "0s", size: "h-1.5 w-1.5", color: "bg-sky-400" },
  { top: "24%", left: "78%", delay: "0.7s", size: "h-1 w-1", color: "bg-emerald-400" },
  { top: "42%", left: "12%", delay: "1.4s", size: "h-1 w-1", color: "bg-cyan-300" },
  { top: "68%", left: "84%", delay: "0.4s", size: "h-1.5 w-1.5", color: "bg-sky-400" },
  { top: "78%", left: "22%", delay: "1.9s", size: "h-1 w-1", color: "bg-emerald-400" },
  { top: "30%", left: "58%", delay: "2.3s", size: "h-1 w-1", color: "bg-sky-300" },
  { top: "60%", left: "40%", delay: "1.1s", size: "h-1 w-1", color: "bg-cyan-400" },
  { top: "18%", left: "42%", delay: "2.8s", size: "h-1.5 w-1.5", color: "bg-emerald-400" },
];

/**
 * Lightweight 60fps CSS 3D orbital crystal for mobile screens & WebGL fallback.
 * Guarantees crisp 3D motion on every phone/in-app browser without WebGL context loss.
 */
function HeroOrbFallback({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative flex h-full w-full items-center justify-center overflow-hidden select-none",
        className
      )}
    >
      {/* Twinkling starfield nodes */}
      {MOBILE_STARS.map((star, idx) => (
        <span
          key={idx}
          className={cn(
            "animate-twinkle pointer-events-none absolute rounded-full opacity-70",
            star.size,
            star.color
          )}
          style={{ top: star.top, left: star.left, animationDelay: star.delay }}
        />
      ))}

      <div
        className="relative h-64 w-64 sm:h-80 sm:w-80"
        style={{ perspective: "900px" }}
      >
        {/* Ambient radial core bloom */}
        <div className="absolute inset-4 rounded-full bg-gradient-to-tr from-[#00629B]/35 via-sky-400/25 to-emerald-400/30 blur-3xl" />

        {/* Orbital Ring 1 — Electric Cyan (tilted 3D plane) */}
        <div
          className="absolute inset-0"
          style={{ transform: "rotateX(66deg) rotateY(18deg)", transformStyle: "preserve-3d" }}
        >
          <div className="h-full w-full rounded-full border-2 border-[#00629B]/45 dark:border-sky-400/55 shadow-[0_0_24px_rgba(56,189,248,0.28)] animate-[orbitSpin3D_14s_linear_infinite]">
            <span className="absolute -top-2 left-1/2 h-3.5 w-3.5 -translate-x-1/2 rounded-full bg-[#00629B] shadow-[0_0_14px_rgba(56,189,248,0.95)] dark:bg-sky-300" />
            <span className="absolute -bottom-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-sky-400 shadow-[0_0_10px_rgba(56,189,248,0.85)]" />
          </div>
        </div>

        {/* Orbital Ring 2 — PES Emerald (counter-tilted 3D plane) */}
        <div
          className="absolute inset-5"
          style={{ transform: "rotateX(62deg) rotateY(-42deg)", transformStyle: "preserve-3d" }}
        >
          <div className="h-full w-full rounded-full border-[1.5px] border-emerald-500/55 dark:border-emerald-400/60 shadow-[0_0_20px_rgba(16,185,129,0.24)] animate-[orbitSpin3D_19s_linear_infinite_reverse]">
            <span className="absolute -bottom-2 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-emerald-500 shadow-[0_0_14px_rgba(16,185,129,0.95)] dark:bg-emerald-300" />
          </div>
        </div>

        {/* Orbital Ring 3 — Outer IEEE Blue Halo */}
        <div
          className="absolute -inset-2"
          style={{ transform: "rotateX(72deg) rotateZ(24deg)", transformStyle: "preserve-3d" }}
        >
          <div className="h-full w-full rounded-full border border-dashed border-[#00629B]/30 dark:border-sky-300/35 animate-[orbitSpin3D_28s_linear_infinite]" />
        </div>

        {/* Floating 3D Geodesic Crystal Core */}
        <div className="absolute inset-12 flex items-center justify-center sm:inset-16">
          <div className="animate-crystal-3d flex h-full w-full items-center justify-center rounded-full border border-sky-400/35 bg-gradient-to-br from-[#00629B]/22 via-sky-400/12 to-emerald-400/18 shadow-[inset_0_1px_16px_rgba(56,189,248,0.25),0_0_32px_rgba(0,98,155,0.22)] backdrop-blur-xs">
            <svg
              viewBox="0 0 100 100"
              className="h-24 w-24 text-[#00629B]/85 dark:text-sky-300/90 sm:h-28 sm:w-28"
              fill="none"
            >
              <polygon
                points="50,6 90,29 90,71 50,94 10,71 10,29"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <polygon
                points="50,6 90,71 10,71"
                stroke="currentColor"
                strokeWidth="1.1"
                opacity="0.65"
              />
              <polygon
                points="50,94 90,29 10,29"
                stroke="#10b981"
                strokeWidth="1.1"
                opacity="0.7"
              />
              <line x1="50" y1="6" x2="50" y2="94" stroke="currentColor" strokeWidth="0.7" opacity="0.35" />
              <circle cx="50" cy="50" r="7" fill="currentColor" opacity="0.85" />
              <circle cx="50" cy="50" r="14" stroke="#10b981" strokeWidth="0.8" opacity="0.45" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class SceneErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode; fallback: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export interface HeroSceneProps {
  className?: string;
}

export function HeroScene({ className }: HeroSceneProps) {
  const isDark = useIsDarkMode();
  const reducedMotion = usePrefersReducedMotion();
  const [webglReady, setWebglReady] = React.useState<boolean | null>(null);
  const [isMobile, setIsMobile] = React.useState<boolean | null>(null);
  const pointerRef = React.useRef({ x: 0, y: 0 });

  React.useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    setWebglReady(isWebGLSupported());
    return () => mq.removeEventListener("change", update);
  }, []);

  React.useEffect(() => {
    if (reducedMotion || isMobile) return;
    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      pointerRef.current.x = nx;
      pointerRef.current.y = ny;
    };
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", handlePointerMove);
  }, [reducedMotion, isMobile]);

  const palette = React.useMemo(() => getPalette(isDark), [isDark]);

  // Mobile (< 1024px) gets the crisp 60fps CSS 3D crystal & orbital rings;
  // Desktop (>= 1024px) keeps the exact full React Three Fiber WebGL scene.
  if (isMobile === true || webglReady === false) {
    return <HeroOrbFallback className={className} />;
  }

  if (isMobile === null || webglReady === null) {
    return <HeroOrbFallback className={cn("opacity-75", className)} />;
  }

  return (
    <SceneErrorBoundary fallback={<HeroOrbFallback className={className} />}>
      <div
        aria-hidden="true"
        className={cn("pointer-events-none relative h-full w-full select-none", className)}
      >
        <Canvas
          dpr={[1, 1.5]}
          frameloop="always"
          camera={{ position: [0, 0, 5.4], fov: 44 }}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
          style={{ background: "transparent" }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener(
              "webglcontextlost",
              (e) => {
                e.preventDefault();
                setWebglReady(false);
              },
              { once: true }
            );
          }}
        >
          <ambientLight intensity={isDark ? 0.55 : 0.85} />
          <pointLight
            position={[4, 4, 5]}
            intensity={isDark ? 1.8 : 1.4}
            color={isDark ? "#38bdf8" : "#00629B"}
          />
          <pointLight
            position={[-4, -3, 3]}
            intensity={isDark ? 1.2 : 0.9}
            color="#10b981"
          />
          <directionalLight position={[0, 5, 2]} intensity={isDark ? 0.6 : 0.9} />
          <IeeeNetworkCore
            palette={palette}
            pointerRef={pointerRef}
            reducedMotion={reducedMotion}
          />
        </Canvas>
      </div>
    </SceneErrorBoundary>
  );
}

export default HeroScene;
