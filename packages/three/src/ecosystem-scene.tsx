'use client';

import { useMemo, useRef, type ReactNode } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { orbitLayout, type OrbitPoint } from './layout';

export interface SceneNode {
  key: string;
  color: string;
}

export interface EcosystemSceneProps {
  nodes: SceneNode[];
  activeKey?: string | null;
  onSelect?: (key: string) => void;
  onReady?: () => void;
}

const ORBIT_RADIUS = 2.7;

function Core() {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    ref.current?.scale.setScalar(1 + Math.sin(clock.elapsedTime * 1.4) * 0.03);
  });
  return (
    <group ref={ref}>
      <mesh>
        <sphereGeometry args={[0.85, 48, 48]} />
        <meshStandardMaterial
          color="#012a30"
          emissive="#89e14d"
          emissiveIntensity={0.5}
          roughness={0.25}
          metalness={0.55}
        />
      </mesh>
      <mesh>
        <sphereGeometry args={[1.15, 32, 32]} />
        <meshBasicMaterial
          color="#89e14d"
          transparent
          opacity={0.12}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

function Rings() {
  return (
    <>
      <mesh rotation-x={Math.PI / 2}>
        <torusGeometry args={[ORBIT_RADIUS, 0.008, 8, 128]} />
        <meshBasicMaterial color="#e6edf3" transparent opacity={0.14} />
      </mesh>
      <mesh rotation-x={Math.PI / 2.6} rotation-z={0.5}>
        <torusGeometry args={[ORBIT_RADIUS + 0.45, 0.005, 8, 128]} />
        <meshBasicMaterial color="#89e14d" transparent opacity={0.1} />
      </mesh>
    </>
  );
}

function Connections({ points, colors }: { points: OrbitPoint[]; colors: string[] }) {
  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(points.length * 6);
    const cols = new Float32Array(points.length * 6);
    points.forEach((p, i) => {
      const c = new THREE.Color(colors[i]);
      positions.set([0, 0, 0, p.x, p.y, p.z], i * 6);
      cols.set([c.r, c.g, c.b, c.r, c.g, c.b], i * 6);
    });
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    return geo;
  }, [points, colors]);

  return (
    <lineSegments geometry={geometry}>
      <lineBasicMaterial vertexColors transparent opacity={0.35} />
    </lineSegments>
  );
}

function Pulses({ points, colors }: { points: OrbitPoint[]; colors: string[] }) {
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(({ clock }) => {
    points.forEach((p, i) => {
      const m = refs.current[i];
      if (!m) return;
      const k = (clock.elapsedTime * 0.22 + i / points.length) % 1;
      m.position.set(p.x * k, p.y * k, p.z * k);
      m.scale.setScalar(0.7 + 0.6 * Math.sin(k * Math.PI));
    });
  });
  return (
    <>
      {points.map((_, i) => (
        <mesh
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
        >
          <sphereGeometry args={[0.05, 12, 12]} />
          <meshBasicMaterial
          color={colors[i] ?? '#89e14d'}
            transparent
            opacity={0.9}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      ))}
    </>
  );
}

function DeptNode({
  point,
  color,
  active,
  onSelect,
}: {
  point: OrbitPoint;
  color: string;
  active: boolean;
  onSelect: () => void;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, active ? 1.4 : 1, 8, delta));
  });
  return (
    <group position={[point.x, point.y, point.z]}>
      <group ref={ref}>
        <mesh
          onClick={(e) => {
            e.stopPropagation();
            onSelect();
          }}
          onPointerOver={() => {
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            document.body.style.cursor = '';
          }}
        >
          <sphereGeometry args={[0.26, 32, 32]} />
          <meshStandardMaterial
            color="#012a30"
            emissive={color}
            emissiveIntensity={active ? 1.1 : 0.55}
            roughness={0.3}
            metalness={0.6}
          />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.4, 24, 24]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={active ? 0.3 : 0.15}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
}

/** Pointer-follow parallax rig (subtle, GPU-only). */
function Rig({ children }: { children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ pointer }, delta) => {
    const g = ref.current;
    if (!g) return;
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, pointer.y * 0.12, 4, delta);
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, pointer.x * 0.2, 4, delta);
  });
  return <group ref={ref}>{children}</group>;
}

function Orbit({
  points,
  colors,
  activeKey,
  onSelect,
}: {
  points: OrbitPoint[];
  colors: string[];
  activeKey?: string | null;
  onSelect?: (key: string) => void;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.1;
  });
  return (
    <group ref={ref}>
      <Connections points={points} colors={colors} />
      <Pulses points={points} colors={colors} />
      {points.map((p, i) => (
        <DeptNode
          key={i}
          point={p}
          color={colors[i] ?? '#89e14d'}
          active={activeKey != null && activeKey === String(i)}
          onSelect={() => onSelect?.(String(i))}
        />
      ))}
    </group>
  );
}

/**
 * Interactive 3D ecosystem (blueprint §6B): glowing lime core, five orbiting
 * department nodes, traveling light pulses, pointer parallax, clickable nodes.
 * Mounted lazily by the web wrapper (ssr:false + IntersectionObserver);
 * dpr capped at 1.5, ~20 draw calls, no external assets.
 */
export function EcosystemScene({ nodes, activeKey, onSelect, onReady }: EcosystemSceneProps) {
  const points = useMemo(() => orbitLayout(nodes.length, ORBIT_RADIUS), [nodes.length]);
  const colors = useMemo(() => nodes.map((n) => n.color), [nodes]);
  const keys = useMemo(() => nodes.map((n) => n.key), [nodes]);

  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 1.1, 6.4], fov: 42 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      onCreated={() => onReady?.()}
      style={{ width: '100%', height: '100%' }}
    >
      <ambientLight intensity={0.7} />
      <directionalLight position={[4, 6, 5]} intensity={1.1} />
      <pointLight position={[0, 0, 0]} color="#89e14d" intensity={6} distance={9} />
      <Rig>
        <Core />
        <Rings />
        <Orbit
          points={points}
          colors={colors}
          activeKey={activeKey != null ? String(keys.indexOf(activeKey)) : null}
          onSelect={(i) => {
            const key = keys[Number(i)];
            if (key) onSelect?.(key);
          }}
        />
      </Rig>
    </Canvas>
  );
}