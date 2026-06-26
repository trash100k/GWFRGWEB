// The hero blade. GLB-first: loads the baked /models/sword.glb and applies the
// CSM cooling material to it; if the asset is missing/unsupported, an error
// boundary falls back to the identical procedural geometry. All per-frame
// animation (cooling, wobble, pour reveal, lock-in settle) is driven here from
// the forge state singleton — no React re-renders in the hot path.

import { Component, useMemo, useRef } from 'react';
import type { ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

import { buildSwordGeometry } from './swordGeometry';
import { BladeMaterial, createBladeUniforms } from './BladeMaterial';
import { makeBrushedTextures } from './textures';
import { forge } from './forgeState';
import { controls } from './controls';

const GLB_URL = `${import.meta.env.BASE_URL}models/sword.glb`;

// Final hero resting pose — angled, point down, hero-lit.
const HERO_ROT_Z = -0.26;
const HERO_ROT_X = 0.14;
const HERO_POS_Y = 0.55;

export interface BladeProps {
  low?: boolean;
}

interface BladeMeshProps extends BladeProps {
  geometry: THREE.BufferGeometry;
  normalMap: THREE.Texture | null;
  roughMap: THREE.Texture | null;
}

function BladeMesh({ geometry, normalMap, roughMap, low = false }: BladeMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  const revealRef = useRef<THREE.Group>(null);
  const uniforms = useMemo(() => createBladeUniforms(roughMap), [roughMap]);

  // normalize the cooling front to the blade's actual vertical extent
  useMemo(() => {
    geometry.computeBoundingBox();
    const bb = geometry.boundingBox!;
    uniforms.uMinY.value = bb.min.y;
    uniforms.uMaxY.value = bb.max.y;
  }, [geometry, uniforms]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    uniforms.uTime.value = t;
    uniforms.uCool.value = forge.cool;
    uniforms.uDisplace.value = forge.displace;
    // live leva tweaks
    uniforms.uEmissiveBoost.value = controls.emissiveBoost;
    uniforms.uDispAmp.value = controls.displaceAmp;
    uniforms.uEmberColor.value.set(controls.emberColor);

    if (revealRef.current) {
      // ACT 2 — blade extrudes/pours out of the guard
      revealRef.current.scale.y = Math.max(0.0001, forge.bladeReveal);
    }
    if (groupRef.current) {
      // hold final hero pose; add a small damped settle wobble on lock-in
      const settle = forge.settle;
      groupRef.current.rotation.z = HERO_ROT_Z + Math.sin(settle * Math.PI * 3.0) * 0.05 * settle;
      groupRef.current.rotation.x = HERO_ROT_X;
    }
  });

  return (
    <group ref={groupRef} position={[0, HERO_POS_Y, 0]} rotation={[HERO_ROT_X, 0, HERO_ROT_Z]}>
      <group ref={revealRef}>
        <mesh geometry={geometry} castShadow={false} receiveShadow={false}>
          <BladeMaterial uniforms={uniforms} normalMap={normalMap} low={low} />
        </mesh>
      </group>
    </group>
  );
}

function GlbBlade({ normalMap, roughMap, low }: Omit<BladeMeshProps, 'geometry'>) {
  const { scene } = useGLTF(GLB_URL);
  const geometry = useMemo(() => {
    let g: THREE.BufferGeometry | null = null;
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!g && m.isMesh) g = m.geometry as THREE.BufferGeometry;
    });
    if (!g) throw new Error('sword.glb contained no mesh');
    return g;
  }, [scene]);

  return <BladeMesh geometry={geometry} normalMap={normalMap} roughMap={roughMap} low={low} />;
}

function ProceduralBlade({ normalMap, roughMap, low }: Omit<BladeMeshProps, 'geometry'>) {
  const geometry = useMemo(() => buildSwordGeometry(), []);
  return <BladeMesh geometry={geometry} normalMap={normalMap} roughMap={roughMap} low={low} />;
}

// Falls back to the procedural blade if the GLB fails to load.
class GlbBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err: unknown) {
    console.warn('[ForgeHero] GLB load failed, using procedural blade:', err);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function Blade({ low = false }: BladeProps) {
  const { normalMap, roughnessMap } = useMemo(
    () => makeBrushedTextures(low ? 128 : 256, low ? 512 : 1024),
    [low],
  );

  return (
    <GlbBoundary
      fallback={<ProceduralBlade normalMap={normalMap} roughMap={roughnessMap} low={low} />}
    >
      <GlbBlade normalMap={normalMap} roughMap={roughnessMap} low={low} />
    </GlbBoundary>
  );
}

useGLTF.preload(GLB_URL);
