// The forge itself: an anvil-black WebGL2 scene. One raking key light, one
// breathing ember rim, deep ambient dark, volumetric-ish exponential fog, and a
// dark IBL environment (Lightformers) so the steel reflects the forge without
// the void ever lifting off black.

import { Suspense, useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';

import { Blade } from './Blade';
import { Sparks } from './Sparks';
import { Effects } from './Effects';
import { forge } from './forgeState';
import { controls } from './controls';
import { FORGE } from './config';

// In frozen (perf-fallback) mode the canvas is on-demand; nudge a few renders so
// the final forged frame definitely paints once the GLB + envmap are ready.
function RenderOnce({ active }: { active: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (!active) return;
    let n = 0;
    const id = setInterval(() => {
      invalidate();
      if (++n > 12) clearInterval(id);
    }, 100);
    return () => clearInterval(id);
  }, [active, invalidate]);
  return null;
}

function EmberLight() {
  const ref = useRef<THREE.PointLight>(null);
  useFrame((state) => {
    const l = ref.current;
    if (!l) return;
    const t = state.clock.elapsedTime;
    // breathe in during ACT 1, then flicker like a live coal; flare on spark.
    const flicker = 0.85 + Math.sin(t * 9.0) * 0.06 + Math.sin(t * 23.0) * 0.04;
    l.intensity = (1.5 + 9.0 * forge.emberPulse) * flicker + forge.spark * 14.0;
    l.color.set(controls.emberColor);
  });
  return <pointLight ref={ref} position={[1.1, 0.1, 1.9]} distance={14} decay={2} intensity={0} />;
}

function Fog() {
  const ref = useRef<THREE.FogExp2>(null);
  useFrame(() => {
    if (ref.current) ref.current.density = controls.fogDensity;
  });
  return <fogExp2 ref={ref} attach="fog" args={[FORGE.fog, controls.fogDensity]} />;
}

export interface ForgeSceneProps {
  low?: boolean;
  /** perf-fallback / reduced-motion: render the static forged result on demand */
  frozen?: boolean;
  /** false when the hero is scrolled off-screen → pause the loop */
  active?: boolean;
}

export function ForgeScene({ low = false, frozen = false, active = true }: ForgeSceneProps) {
  const frameloop = frozen ? 'demand' : active ? 'always' : 'never';
  return (
    <Canvas
      frameloop={frameloop}
      gl={{
        antialias: !low,
        powerPreference: 'high-performance',
        alpha: false,
        stencil: false,
        depth: true,
      }}
      dpr={low ? [1, 1.5] : [1, 2]}
      camera={{ position: [0.15, 0.35, 6.2], fov: 32, near: 0.1, far: 60 }}
      onCreated={({ gl, scene }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.0;
        scene.background = new THREE.Color('#000000');
      }}
    >
      <RenderOnce active={frozen} />
      <color attach="background" args={['#000000']} />
      <Fog />

      <ambientLight intensity={0.05} />
      {/* raking key — cool, from upper-left, to carve the brushed steel */}
      <directionalLight position={[-3.4, 4.2, 2.6]} intensity={2.4} color={FORGE.steelKey} />
      {/* faint cool back-rim to separate the blade from the void */}
      <directionalLight position={[2.5, 1.5, -3.5]} intensity={0.5} color={'#3a4a66'} />
      <EmberLight />

      {/* dark IBL: gives the steel real reflections; background stays black */}
      <Environment resolution={low ? 64 : 256} frames={1} background={false}>
        <Lightformer
          form="rect"
          intensity={1.6}
          color={FORGE.steelKey}
          scale={[5, 9, 1]}
          position={[-4, 3, -2]}
          rotation-y={Math.PI / 4}
        />
        <Lightformer
          form="rect"
          intensity={3.2}
          color={FORGE.ember}
          scale={[0.7, 5, 1]}
          position={[3, 0, 1.5]}
          rotation-y={-Math.PI / 3}
        />
        <Lightformer
          form="rect"
          intensity={0.35}
          color={'#1a2233'}
          scale={[12, 12, 1]}
          position={[0, 5, -6]}
        />
      </Environment>

      <Suspense fallback={null}>
        <Blade low={low} />
      </Suspense>
      <Sparks origin={[0.15, 0.7, 0.5]} low={low} />

      <Effects
        bloomIntensity={controls.bloomIntensity}
        enableHaze={!low && !frozen && controls.enableHaze}
        enableGrain={!low && !frozen && controls.enableGrain}
      />
    </Canvas>
  );
}
