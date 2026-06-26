// The hero blade. GLB-first: loads the baked /models/sword.glb and applies the
// CSM cooling material to it; if the asset is missing/unsupported, an error
// boundary falls back to the identical procedural geometry. All per-frame
// animation (cooling, wobble, pour reveal, lock-in settle, knot glow) is driven
// here from the forge state singleton — no React re-renders in the hot path.

import { Component, useMemo, useRef } from 'react';
import type { ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

import { buildSwordGeometry, swordMetrics } from './swordGeometry';
import { BladeMaterial, createBladeUniforms } from './BladeMaterial';
import { makeBrushedTextures, makeInlayTextures, makeTriskeleTexture } from './textures';
import { forge } from './forgeState';
import { controls } from './controls';
import { FORGE } from './config';

const GLB_URL = `${import.meta.env.BASE_URL}models/sword.glb`;
const METRICS = swordMetrics();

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
  inlayMask: THREE.Texture | null;
  triskele: THREE.Texture;
}

function BladeMesh({ geometry, normalMap, roughMap, inlayMask, triskele, low = false }: BladeMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  const revealRef = useRef<THREE.Group>(null);
  const triRefs = useRef<THREE.MeshStandardMaterial[]>([]);
  const uniforms = useMemo(() => createBladeUniforms(roughMap, inlayMask), [roughMap, inlayMask]);

  // tile the brushed normal down the (0..1) blade length
  useMemo(() => {
    if (normalMap) {
      normalMap.wrapT = THREE.RepeatWrapping;
      normalMap.repeat.set(1, 6);
      normalMap.needsUpdate = true;
    }
  }, [normalMap]);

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
    uniforms.uKnotGlow.value = forge.knotGlow;
    // live leva tweaks
    uniforms.uEmissiveBoost.value = controls.emissiveBoost;
    uniforms.uDispAmp.value = controls.displaceAmp;
    uniforms.uEmberColor.value.set(controls.emberColor);

    // pommel triskele: glows molten while hot, settles to a residual ember pulse
    const triHot = (1 - forge.cool) * 4.5;
    const triResidual = forge.knotGlow * (0.5 + 0.3 * Math.sin(t * 1.6));
    const triInt = triHot + triResidual;
    for (const m of triRefs.current) if (m) m.emissiveIntensity = triInt;

    if (revealRef.current) {
      revealRef.current.scale.y = Math.max(0.0001, forge.bladeReveal);
    }
    if (groupRef.current) {
      const settle = forge.settle;
      groupRef.current.rotation.z = HERO_ROT_Z + Math.sin(settle * Math.PI * 3.0) * 0.05 * settle;
      groupRef.current.rotation.x = HERO_ROT_X;
    }
  });

  const decalR = METRICS.pommelRadius * 0.82;
  const decalZ = METRICS.pommelThick * 0.5 + 0.004;

  return (
    <group ref={groupRef} position={[0, HERO_POS_Y, 0]} rotation={[HERO_ROT_X, 0, HERO_ROT_Z]}>
      <group ref={revealRef}>
        <mesh geometry={geometry} castShadow={false} receiveShadow={false}>
          <BladeMaterial uniforms={uniforms} normalMap={normalMap} low={low} />
        </mesh>

        {/* pommel triskele decals (front + back) */}
        {[1, -1].map((s, i) => (
          <mesh
            key={s}
            position={[0, METRICS.pommelY, s * decalZ]}
            rotation={[0, s === 1 ? 0 : Math.PI, 0]}
          >
            <circleGeometry args={[decalR, 40]} />
            <meshStandardMaterial
              ref={(m) => {
                if (m) triRefs.current[i] = m;
              }}
              color="#15100c"
              metalness={1}
              roughness={0.4}
              emissive={FORGE.emberHot}
              emissiveMap={triskele}
              emissiveIntensity={0}
              toneMapped
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function GlbBlade(props: Omit<BladeMeshProps, 'geometry'>) {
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

  return <BladeMesh geometry={geometry} {...props} />;
}

function ProceduralBlade(props: Omit<BladeMeshProps, 'geometry'>) {
  const geometry = useMemo(() => buildSwordGeometry(), []);
  return <BladeMesh geometry={geometry} {...props} />;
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
  const inlay = useMemo(() => makeInlayTextures(low ? 96 : 160, low ? 768 : 1280), [low]);
  const triskele = useMemo(() => makeTriskeleTexture(low ? 128 : 256), [low]);

  const shared = {
    normalMap,
    roughMap: roughnessMap,
    inlayMask: inlay.mask,
    triskele,
    low,
  };

  return (
    <GlbBoundary fallback={<ProceduralBlade {...shared} />}>
      <GlbBlade {...shared} />
    </GlbBoundary>
  );
}

useGLTF.preload(GLB_URL);
