// The molten → brushed-steel material: a MeshPhysicalMaterial with our cooling
// shader injected via three-custom-shader-material (CSM). PBR lighting + envMap
// reflections stay intact; we only drive emissive, roughness, metalness and the
// liquid vertex wobble.

import { forwardRef, useMemo } from 'react';
import * as THREE from 'three';
import CustomShaderMaterial from 'three-custom-shader-material';
import { BLADE_FRAGMENT, BLADE_VERTEX } from './shaders';
import { FORGE } from './config';

export interface BladeUniforms {
  uTime: { value: number };
  uCool: { value: number };
  uDisplace: { value: number };
  uDispAmp: { value: number };
  uNoiseScale: { value: number };
  uMinY: { value: number };
  uMaxY: { value: number };
  uEmissiveBoost: { value: number };
  uRim: { value: number };
  uEmberColor: { value: THREE.Color };
  uRoughMap: { value: THREE.Texture | null };
  uInlay: { value: THREE.Texture | null };
  uInlayRepeat: { value: number };
  uKnotGlow: { value: number };
}

export function createBladeUniforms(
  roughMap: THREE.Texture | null,
  inlayMask: THREE.Texture | null,
): BladeUniforms {
  return {
    uTime: { value: 0 },
    uCool: { value: 0 },
    uDisplace: { value: 1 },
    uDispAmp: { value: 0.06 },
    uNoiseScale: { value: 2.2 },
    uMinY: { value: -2.55 },
    uMaxY: { value: 0 },
    uEmissiveBoost: { value: 1.0 },
    uRim: { value: 1.0 },
    uEmberColor: { value: new THREE.Color(FORGE.emberHot) },
    uRoughMap: { value: roughMap },
    uInlay: { value: inlayMask },
    uInlayRepeat: { value: 5.0 },
    uKnotGlow: { value: 0 },
  };
}

export interface BladeMaterialProps {
  uniforms: BladeUniforms;
  normalMap: THREE.Texture | null;
  /** lower fidelity on mobile/perf-constrained devices */
  low?: boolean;
}

// CSM extends the base material, so the ref is (roughly) a MeshPhysicalMaterial.
export const BladeMaterial = forwardRef<THREE.Material, BladeMaterialProps>(function BladeMaterial(
  { uniforms, normalMap, low = false },
  ref,
) {
  // Stable normalScale vector
  const normalScale = useMemo(() => new THREE.Vector2(0.55, 0.55), []);

  return (
    <CustomShaderMaterial
      ref={ref as never}
      baseMaterial={THREE.MeshPhysicalMaterial}
      vertexShader={BLADE_VERTEX}
      fragmentShader={BLADE_FRAGMENT}
      uniforms={uniforms as unknown as Record<string, THREE.IUniform>}
      metalness={1}
      roughness={0.34}
      normalMap={low ? null : normalMap}
      normalScale={normalScale}
      anisotropy={low ? 0 : 0.9}
      anisotropyRotation={Math.PI * 0.5}
      clearcoat={low ? 0 : 0.5}
      clearcoatRoughness={0.32}
      envMapIntensity={1.15}
      side={THREE.DoubleSide}
      dithering
    />
  );
});
