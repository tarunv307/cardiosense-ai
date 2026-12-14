import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

interface HeartModelProps {
  bpm?: number | null;
  active?: boolean;
  scale?: number;
  position?: [number, number, number];
  mouseParallax?: boolean;
  glowIntensity?: number;
}

export function HeartModel({
  bpm = 72,
  active = true,
  scale = 1,
  position = [0, 0, 0],
  mouseParallax = false,
  glowIntensity = 0.25,
}: HeartModelProps) {
  const { scene } = useGLTF('/models/heart.glb');
  const groupRef = useRef<THREE.Group>(null);
  const phaseRef = useRef(0);

  const clonedScene = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
        obj.material = obj.material.clone();
        if (obj.name.startsWith('Coronary')) {
          obj.material.emissive = new THREE.Color('#C4122F');
          obj.material.emissiveIntensity = glowIntensity;
        }
      }
    });
    return clone;
  }, [scene, glowIntensity]);

  useFrame((state, delta) => {
    const grp = groupRef.current;
    if (!grp) return;

    if (active && bpm && bpm > 0) {
      const freq = Math.max(0.5, Math.min(3.5, bpm / 60));
      phaseRef.current = (phaseRef.current + delta * freq) % 1;
      const p = phaseRef.current;
      // Physiological double-beat systole/diastole (lub-dub)
      const lub = Math.exp(-((p - 0.16) ** 2) / (2 * 0.035 ** 2));
      const dub = 0.6 * Math.exp(-((p - 0.30) ** 2) / (2 * 0.04 ** 2));
      const pulse = 1 + 0.065 * (lub + dub);
      grp.scale.setScalar(scale * pulse);
    } else {
      grp.scale.lerp(new THREE.Vector3(scale, scale, scale), 0.1);
    }

    if (mouseParallax) {
      const targetY = state.pointer.x * 0.22 + Math.sin(state.clock.elapsedTime * 0.4) * 0.08;
      const targetX = -state.pointer.y * 0.14;
      grp.rotation.y = THREE.MathUtils.lerp(grp.rotation.y, targetY, 0.06);
      grp.rotation.x = THREE.MathUtils.lerp(grp.rotation.x, targetX, 0.06);
    } else {
      grp.rotation.y += delta * 0.22;
    }
  });

  return (
    <group ref={groupRef} position={position}>
      <primitive object={clonedScene} />
    </group>
  );
}

if (typeof window !== 'undefined') {
  useGLTF.preload('/models/heart.glb');
}
