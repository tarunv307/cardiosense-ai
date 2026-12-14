import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, useGLTF } from '@react-three/drei';
import * as THREE from 'three';

interface WearableModelProps {
  scale?: number;
  position?: [number, number, number];
  showLabels?: boolean;
  autoRotate?: boolean;
}

const LABELS: Array<{ text: string; detail: string; pos: [number, number, number] }> = [
  { text: 'ESP32-C3', detail: 'BLE 5.0 + Wi-Fi MCU', pos: [-0.45, 0.35, 0.32] },
  { text: 'AD8232', detail: '250 Hz ECG + LO+/LO-', pos: [0.45, 0.35, 0.32] },
  { text: 'MPU6050', detail: '50 Hz 6-axis IMU', pos: [0.48, -0.25, 0.32] },
  { text: 'RA / LA / RL', detail: '3 Chest Electrodes', pos: [-1.3, 0.86, 0.06] },
];

export function WearableModel({
  scale = 1,
  position = [0, 0, 0],
  showLabels = true,
  autoRotate = true,
}: WearableModelProps) {
  const { scene } = useGLTF('/models/wearable.glb');
  const groupRef = useRef<THREE.Group>(null);
  const cloned = useMemo(() => scene.clone(true), [scene]);

  useFrame((_, delta) => {
    if (groupRef.current && autoRotate) {
      groupRef.current.rotation.y += delta * 0.28;
    }
  });

  return (
    <group ref={groupRef} scale={scale} position={position}>
      <primitive object={cloned} />
      {showLabels &&
        LABELS.map((item) => (
          <Html key={item.text} position={item.pos} center distanceFactor={6}>
            <div className="pointer-events-none select-none rounded-lg border border-cs-border bg-white/95 px-2.5 py-1 text-[10px] shadow-sm whitespace-nowrap text-[#0E1A2B]">
              <span className="font-bold block">{item.text}</span>
              <span className="text-[#4A5568]">{item.detail}</span>
            </div>
          </Html>
        ))}
    </group>
  );
}

if (typeof window !== 'undefined') {
  useGLTF.preload('/models/wearable.glb');
}
