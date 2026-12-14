import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import * as THREE from 'three';

export function buildEcgCurvePoints(width = 6, cycles = 3, yOffset = 0, zOffset = 0): [number, number, number][] {
  const total = 240;
  const pts: [number, number, number][] = [];
  for (let i = 0; i < total; i++) {
    const t = i / (total - 1);
    const x = (t - 0.5) * width;
    const phase = (t * cycles) % 1;
    const p = 0.08 * Math.exp(-((phase - 0.16) ** 2) / (2 * 0.018 ** 2));
    const q = -0.10 * Math.exp(-((phase - 0.27) ** 2) / (2 * 0.007 ** 2));
    const r = 0.85 * Math.exp(-((phase - 0.30) ** 2) / (2 * 0.008 ** 2));
    const s = -0.18 * Math.exp(-((phase - 0.33) ** 2) / (2 * 0.008 ** 2));
    const tw = 0.18 * Math.exp(-((phase - 0.52) ** 2) / (2 * 0.036 ** 2));
    pts.push([x, yOffset + p + q + r + s + tw, zOffset]);
  }
  return pts;
}

export function EcgGraphGridPlane({ visible = true }: { visible?: boolean }) {
  const gridLines = useMemo(() => {
    const lines: [number, number, number][][] = [];
    for (let x = -3.2; x <= 3.21; x += 0.4) {
      lines.push([
        [x, -1.4, -0.1],
        [x, 1.4, -0.1],
      ]);
    }
    for (let y = -1.2; y <= 1.21; y += 0.4) {
      lines.push([
        [-3.2, y, -0.1],
        [3.2, y, -0.1],
      ]);
    }
    return lines;
  }, []);

  const ecgPoints = useMemo(() => buildEcgCurvePoints(6.0, 3, -0.1, 0.05), []);
  const pulseRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!pulseRef.current || !visible) return;
    const u = (state.clock.elapsedTime * 0.32) % 1;
    const idx = Math.min(ecgPoints.length - 1, Math.floor(u * ecgPoints.length));
    const pt = ecgPoints[idx];
    pulseRef.current.position.set(pt[0], pt[1], pt[2]);
  });

  if (!visible) return null;

  return (
    <group>
      <mesh position={[0, 0, -0.15]}>
        <planeGeometry args={[6.6, 2.9]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.8} transparent opacity={0.92} />
      </mesh>
      {gridLines.map((pts, i) => (
        <Line key={i} points={pts} color="#F6D5D5" lineWidth={1} />
      ))}
      <Line points={ecgPoints} color="#C4122F" lineWidth={3} />
      <mesh ref={pulseRef}>
        <sphereGeometry args={[0.075, 16, 16]} />
        <meshStandardMaterial color="#C4122F" emissive="#C4122F" emissiveIntensity={2.2} />
      </mesh>
    </group>
  );
}

export function DataFlowParticles({ visible = true }: { visible?: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const nodes = useMemo(
    () => [
      { pos: [-2.4, 0, 0] as [number, number, number], color: '#0E1A2B' },
      { pos: [-1.2, 0.35, 0] as [number, number, number], color: '#C4122F' },
      { pos: [0.0, 0, 0] as [number, number, number], color: '#0E1A2B' },
      { pos: [1.2, -0.3, 0] as [number, number, number], color: '#4A5568' },
      { pos: [2.4, 0.2, 0] as [number, number, number], color: '#0E1A2B' },
    ],
    []
  );

  const curve = useMemo(
    () => new THREE.CatmullRomCurve3(nodes.map((n) => new THREE.Vector3(...n.pos))),
    [nodes]
  );
  const pathPoints = useMemo(
    () => curve.getPoints(60).map((p) => [p.x, p.y, p.z] as [number, number, number]),
    [curve]
  );

  const packetRef = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (!packetRef.current || !visible) return;
    const t = (state.clock.elapsedTime * 0.28) % 1;
    const pos = curve.getPointAt(t);
    packetRef.current.position.copy(pos);
  });

  if (!visible) return null;

  return (
    <group ref={groupRef}>
      <Line points={pathPoints} color="#C4122F" lineWidth={2.5} />
      {nodes.map((n, idx) => (
        <mesh key={idx} position={n.pos}>
          <sphereGeometry args={[0.16, 20, 20]} />
          <meshStandardMaterial color={n.color} roughness={0.35} metalness={0.3} />
        </mesh>
      ))}
      <mesh ref={packetRef}>
        <sphereGeometry args={[0.11, 16, 16]} />
        <meshStandardMaterial color="#C4122F" emissive="#C4122F" emissiveIntensity={2.5} />
      </mesh>
    </group>
  );
}
