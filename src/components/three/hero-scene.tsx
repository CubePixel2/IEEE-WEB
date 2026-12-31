"use client";

import * as React from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { cn } from "@/lib/utils";
import { HeroSceneFallback } from "@/components/three/hero-scene-fallback";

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

function AmbientStarfield({
  palette,
  reducedMotion,
  count,
}: {
  palette: ScenePalette;
  reducedMotion: boolean;
  count: number;
}) {
  const pointsRef = React.useRef<THREE.Points>(null);

  const geometry = React.useMemo(() => {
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
  }, [count]);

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
        size={count < 80 ? 0.07 : 0.055}
        color={palette.nodePrimary}
        transparent
        opacity={0.55}
        sizeAttenuation
      />
    </points>
  );
}

function IeeeNetworkCore({
  palette,
  pointerRef,
  reducedMotion,
  quality,
}: NetworkCoreProps & { quality: "high" | "medium" }) {
  const isMedium = quality === "medium";
  const rootRef = React.useRef<THREE.Group>(null);
  const outerWireRef = React.useRef<THREE.Mesh>(null);
  const innerCoreRef = React.useRef<THREE.Mesh>(null);
  const ringOneRef = React.useRef<THREE.Group>(null);
  const ringTwoRef = React.useRef<THREE.Group>(null);
  const constellationRef = React.useRef<THREE.Group>(null);

  const { nodes, lineGeometry } = React.useMemo(
    () => buildConstellation(isMedium ? 8 : 16, 2.05),
    [isMedium]
  );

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

  const ringSegments = isMedium ? 64 : 128;
  const sphereSegments = isMedium ? 8 : 12;

  return (
    <group>
      <AmbientStarfield
        palette={palette}
        reducedMotion={reducedMotion}
        count={isMedium ? 42 : 140}
      />
      <group ref={rootRef} scale={1.12}>
      {/* Central wireframe geodesic icosahedron crystal */}
      <mesh ref={outerWireRef}>
        <icosahedronGeometry args={[1.08, isMedium ? 0 : 1]} />
        <meshStandardMaterial
          color={palette.coreWire}
          emissive={palette.coreEmissive}
          emissiveIntensity={0.65}
          wireframe
          transparent
          opacity={0.78}
        />
      </mesh>

      {/* Translucent luminous inner crystal core (skip heavy transmission pass on medium tier) */}
      <mesh ref={innerCoreRef}>
        <icosahedronGeometry args={[0.64, 0]} />
        {isMedium ? (
          <meshStandardMaterial
            color={palette.coreFill}
            emissive={palette.coreEmissive}
            emissiveIntensity={0.48}
            roughness={0.25}
            metalness={0.2}
            transparent
            opacity={0.58}
          />
        ) : (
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
        )}
      </mesh>

      {/* Orbital Energy Ring 1 — Electric Cyan */}
      <group rotation={[Math.PI * 0.36, Math.PI * 0.18, 0]}>
        <group ref={ringOneRef}>
          <mesh>
            <torusGeometry args={[1.62, 0.018, isMedium ? 10 : 16, ringSegments]} />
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
            <sphereGeometry args={[0.075, sphereSegments, sphereSegments]} />
            <meshStandardMaterial
              color={palette.ringPrimary}
              emissive={palette.ringPrimary}
              emissiveIntensity={1.6}
            />
          </mesh>
          {!isMedium && (
            <mesh position={[-1.62, 0, 0]}>
              <sphereGeometry args={[0.048, 16, 16]} />
              <meshStandardMaterial
                color={palette.nodePrimary}
                emissive={palette.ringPrimary}
                emissiveIntensity={1.2}
              />
            </mesh>
          )}
        </group>
      </group>

      {/* Orbital Energy Ring 2 — PES Emerald */}
      <group rotation={[-Math.PI * 0.32, Math.PI * 0.44, Math.PI * 0.15]}>
        <group ref={ringTwoRef}>
          <mesh>
            <torusGeometry args={[1.92, 0.015, isMedium ? 10 : 16, ringSegments]} />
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
            <sphereGeometry args={[0.07, sphereSegments, sphereSegments]} />
            <meshStandardMaterial
              color={palette.nodeAccent}
              emissive={palette.ringSecondary}
              emissiveIntensity={1.5}
            />
          </mesh>
        </group>
      </group>

      {/* Orbital Energy Ring 3 — Deep IEEE Blue halo (high tier only) */}
      {!isMedium && (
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
      )}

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
            <sphereGeometry args={[node.radius, sphereSegments, sphereSegments]} />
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
  /** Rendering quality tier supplied by Adaptive3D ("high" | "medium"). */
  quality?: "high" | "medium";
  /** Optional reduced-motion override supplied by Adaptive3D. */
  reducedMotionOverride?: boolean;
  /** Optional callback fired if the WebGL context is lost at runtime. */
  onContextLost?: () => void;
}

export function HeroScene({
  className,
  quality = "high",
  reducedMotionOverride,
  onContextLost,
}: HeroSceneProps) {
  const isDark = useIsDarkMode();
  const isMedium = quality === "medium";
  const detectedReducedMotion = usePrefersReducedMotion();
  const reducedMotion = reducedMotionOverride ?? detectedReducedMotion;
  const [contextLost, setContextLost] = React.useState(false);
  const pointerRef = React.useRef({ x: 0, y: 0 });

  React.useEffect(() => {
    if (reducedMotion) return;
    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      pointerRef.current.x = nx;
      pointerRef.current.y = ny;
    };
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", handlePointerMove);
  }, [reducedMotion]);

  const palette = React.useMemo(() => getPalette(isDark), [isDark]);

  if (contextLost) {
    return <HeroSceneFallback className={className} />;
  }

  return (
    <SceneErrorBoundary fallback={<HeroSceneFallback className={className} />}>
      <div
        aria-hidden="true"
        className={cn("pointer-events-none relative h-full w-full select-none", className)}
      >
        <Canvas
          key={quality}
          dpr={isMedium ? [1, 1.15] : [1, 1.5]}
          frameloop="always"
          camera={{ position: [0, 0, 5.4], fov: 44 }}
          gl={{
            antialias: !isMedium,
            alpha: true,
            powerPreference: isMedium ? "default" : "high-performance",
          }}
          style={{ background: "transparent" }}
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
            quality={quality}
          />
        </Canvas>
      </div>
    </SceneErrorBoundary>
  );
}

export default HeroScene;
