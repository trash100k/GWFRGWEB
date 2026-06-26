// Quench steam — a soft puff that rises and dissipates as the blade cools.
// Greyish, normal-blended (smoke, not light), driven by forge.steam (0→1).

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { forge } from './forgeState';

function softSprite(): THREE.CanvasTexture {
  const s = 64;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255,255,255,0.9)');
  g.addColorStop(0.4, 'rgba(220,220,225,0.35)');
  g.addColorStop(1, 'rgba(200,200,210,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export function Steam({ count = 26, origin = [0, -0.4, 0.2] as [number, number, number], low = false }) {
  const n = low ? Math.floor(count / 2) : count;
  const pointsRef = useRef<THREE.Points>(null);
  const matRef = useRef<THREE.PointsMaterial>(null);
  const sprite = useMemo(softSprite, []);

  const { positions, seed } = useMemo(() => {
    const positions = new Float32Array(n * 3);
    const seed = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 0.5;
      positions[i * 3 + 1] = Math.random() * 0.4;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 0.4;
      seed[i * 2] = 0.5 + Math.random(); // rise speed
      seed[i * 2 + 1] = Math.random() * Math.PI * 2;
    }
    return { positions, seed };
  }, [n]);

  useFrame((state) => {
    const pts = pointsRef.current;
    const mat = matRef.current;
    if (!pts || !mat) return;
    const env = Math.sin(Math.min(forge.steam, 1) * Math.PI); // 0→1→0
    if (env < 0.002) {
      pts.visible = false;
      return;
    }
    pts.visible = true;
    mat.opacity = env * 0.32;
    mat.size = (low ? 0.7 : 0.9) * (0.5 + forge.steam * 1.6);

    const arr = pts.geometry.attributes.position.array as Float32Array;
    const t = state.clock.elapsedTime;
    const rise = forge.steam;
    for (let i = 0; i < n; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 0.02 + arr[i * 3] + Math.sin(t + seed[i * 2 + 1]) * 0.004;
      arr[i * 3 + 1] = 0.2 + rise * seed[i * 2] * 2.4 + (i / n) * 0.4;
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
        map={sprite}
        color="#b9c0cc"
        size={0.9}
        sizeAttenuation
        transparent
        opacity={0}
        depthWrite={false}
        blending={THREE.NormalBlending}
        toneMapped
      />
    </points>
  );
}
