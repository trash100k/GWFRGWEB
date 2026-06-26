// A single spark burst on blade lock-in (ACT 4), driven by forge.spark (0 → 1).
// Additive, untonemapped, bright ember points → caught by emissive bloom.

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { forge } from './forgeState';
import { FORGE } from './config';

const COUNT = 90;

export interface SparksProps {
  /** burst origin (near the blade, in world space) */
  origin?: [number, number, number];
  low?: boolean;
}

export function Sparks({ origin = [0.2, 0.4, 0.3], low = false }: SparksProps) {
  const pointsRef = useRef<THREE.Points>(null);
  const matRef = useRef<THREE.PointsMaterial>(null);

  const { positions, velocities } = useMemo(() => {
    const count = low ? Math.floor(COUNT / 2) : COUNT;
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      // mostly upward/outward fan, like flung sparks off the anvil
      const a = Math.random() * Math.PI * 2;
      const up = 0.5 + Math.random() * 1.2;
      const r = 0.4 + Math.random() * 1.6;
      velocities[i * 3] = Math.cos(a) * r;
      velocities[i * 3 + 1] = up;
      velocities[i * 3 + 2] = Math.sin(a) * r * 0.6;
    }
    return { positions, velocities };
  }, [low]);

  const color = useMemo(() => new THREE.Color(FORGE.emberHot).multiplyScalar(2.6), []);

  useFrame(() => {
    const s = forge.spark;
    const pts = pointsRef.current;
    const mat = matRef.current;
    if (!pts || !mat) return;

    // hidden unless mid-burst
    const env = Math.sin(Math.min(s, 1) * Math.PI); // 0 → 1 → 0 across the burst
    mat.opacity = env;
    if (env < 0.001) {
      pts.visible = false;
      return;
    }
    pts.visible = true;

    const arr = pts.geometry.attributes.position.array as Float32Array;
    const age = s; // 0..1
    const grav = -1.4 * age * age;
    for (let i = 0; i < arr.length / 3; i++) {
      arr[i * 3] = velocities[i * 3] * age * 0.9;
      arr[i * 3 + 1] = velocities[i * 3 + 1] * age + grav;
      arr[i * 3 + 2] = velocities[i * 3 + 2] * age * 0.9;
    }
    pts.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} position={origin} visible={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        ref={matRef}
        color={color}
        size={low ? 0.035 : 0.045}
        sizeAttenuation
        transparent
        opacity={0}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </points>
  );
}
