// Continuously-rising forge embers — strongest during the pour/cool, fading once
// the blade is forged. Additive, untonemapped → caught by bloom.

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { forge } from './forgeState';
import { FORGE } from './config';

export function Embers({ count = 140, low = false }: { count?: number; low?: boolean }) {
  const n = low ? Math.floor(count / 2) : count;
  const pointsRef = useRef<THREE.Points>(null);
  const matRef = useRef<THREE.PointsMaterial>(null);

  const { positions, seed } = useMemo(() => {
    const positions = new Float32Array(n * 3);
    const seed = new Float32Array(n * 3); // x: speed, y: phase, z: drift
    for (let i = 0; i < n; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 3.4;
      positions[i * 3 + 1] = Math.random() * 5 - 2.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 2.2;
      seed[i * 3] = 0.4 + Math.random() * 0.9;
      seed[i * 3 + 1] = Math.random() * Math.PI * 2;
      seed[i * 3 + 2] = (Math.random() - 0.5) * 0.5;
    }
    return { positions, seed };
  }, [n]);

  const color = useMemo(() => new THREE.Color(FORGE.ember).multiplyScalar(2.2), []);

  useFrame((state, dt) => {
    const pts = pointsRef.current;
    const mat = matRef.current;
    if (!pts || !mat) return;
    // more embers while pouring/cooling, a low ambient drift afterwards
    const activity = Math.max(forge.bladeReveal * (1 - forge.cool * 0.6), 0.12);
    mat.opacity = 0.25 + 0.75 * activity;

    const arr = pts.geometry.attributes.position.array as Float32Array;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < n; i++) {
      arr[i * 3] += Math.sin(t * 0.6 + seed[i * 3 + 1]) * seed[i * 3 + 2] * dt;
      arr[i * 3 + 1] += seed[i * 3] * dt * (0.5 + activity);
      if (arr[i * 3 + 1] > 3.0) {
        arr[i * 3 + 1] = -2.6;
        arr[i * 3] = (Math.random() - 0.5) * 3.0;
      }
    }
    pts.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        ref={matRef}
        color={color}
        size={low ? 0.022 : 0.028}
        sizeAttenuation
        transparent
        opacity={0.4}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </points>
  );
}
