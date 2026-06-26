// Postprocessing. Desktop gets the full cinematic stack; low-power / frozen get
// a light stack. Bloom is emissive-only (high luminance threshold) so the
// anvil-black void stays black.

import { useMemo } from 'react';
import type { RefObject } from 'react';
import * as THREE from 'three';
import {
  Bloom,
  ChromaticAberration,
  DepthOfField,
  EffectComposer,
  GodRays,
  Noise,
  SMAA,
  Vignette,
  wrapEffect,
} from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import { HeatHazeEffect } from './HeatHazeEffect';

const HeatHaze = wrapEffect(HeatHazeEffect);

export interface EffectsProps {
  bloomIntensity?: number;
  enableHaze?: boolean;
  enableGrain?: boolean;
  low?: boolean;
  frozen?: boolean;
  sun?: RefObject<THREE.Mesh | null>;
}

export function Effects({
  bloomIntensity = 1.25,
  enableGrain = true,
  low = false,
  frozen = false,
  sun,
}: EffectsProps) {
  const caOffset = useMemo(() => new THREE.Vector2(0.0007, 0.0009), []);

  // Low-power / frozen: keep it light and reliable.
  if (low || frozen) {
    return (
      <EffectComposer multisampling={low ? 0 : 2} enableNormalPass={false}>
        <Bloom intensity={bloomIntensity} luminanceThreshold={1.0} luminanceSmoothing={0.22} mipmapBlur radius={0.7} />
        <Vignette eskil={false} offset={0.28} darkness={0.96} />
      </EffectComposer>
    );
  }

  // Desktop cinematic stack.
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <Bloom intensity={bloomIntensity} luminanceThreshold={1.0} luminanceSmoothing={0.22} mipmapBlur radius={0.78} levels={8} />
      {sun?.current ? (
        <GodRays
          sun={sun.current}
          blendFunction={BlendFunction.SCREEN}
          samples={60}
          density={0.92}
          decay={0.92}
          weight={0.4}
          exposure={0.5}
          clampMax={1.0}
          blur
        />
      ) : (
        <></>
      )}
      <DepthOfField focusDistance={0.0} focalLength={0.045} bokehScale={2.6} height={480} />
      <ChromaticAberration blendFunction={BlendFunction.NORMAL} offset={caOffset} radialModulation modulationOffset={0.4} />
      <HeatHaze />
      <Vignette eskil={false} offset={0.26} darkness={0.98} />
      {enableGrain ? <Noise premultiply blendFunction={BlendFunction.SCREEN} opacity={0.04} /> : <></>}
      <SMAA />
    </EffectComposer>
  );
}
