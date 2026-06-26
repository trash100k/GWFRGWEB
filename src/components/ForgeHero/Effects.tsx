// Postprocessing stack. Bloom is tuned emissive-ONLY (high luminance threshold)
// so the molten metal and sparks glow while the anvil-black void stays black.

import { useMemo } from 'react';
import { EffectComposer, Bloom, Vignette, Noise, wrapEffect } from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import { HeatHazeEffect } from './HeatHazeEffect';

const HeatHaze = wrapEffect(HeatHazeEffect);

export interface EffectsProps {
  bloomIntensity?: number;
  enableHaze?: boolean;
  enableGrain?: boolean;
}

export function Effects({
  bloomIntensity = 1.25,
  enableHaze = true,
  enableGrain = true,
}: EffectsProps) {
  // Stable element list keeps the composer from rebuilding each render.
  const haze = useMemo(() => (enableHaze ? <HeatHaze key="haze" /> : null), [enableHaze]);

  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <Bloom
        intensity={bloomIntensity}
        luminanceThreshold={1.0}
        luminanceSmoothing={0.22}
        mipmapBlur
        radius={0.72}
        levels={7}
      />
      {haze ?? <></>}
      <Vignette eskil={false} offset={0.28} darkness={0.96} />
      {enableGrain ? (
        <Noise premultiply blendFunction={BlendFunction.SCREEN} opacity={0.045} />
      ) : (
        <></>
      )}
    </EffectComposer>
  );
}
