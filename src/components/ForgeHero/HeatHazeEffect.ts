// Heat-haze: a screen-space UV-distortion postprocessing effect that shimmers
// the central column where the hot metal sits, and decays as the blade cools.
// Strength is read from the forge state singleton each frame (no React).

import { Effect } from 'postprocessing';
import * as THREE from 'three';
import { forge } from './forgeState';

const fragment = /* glsl */ `
uniform float uTime;
uniform float uStrength;

void mainUv(inout vec2 uv) {
  float m = smoothstep(0.0, 0.4, uStrength);
  if (m <= 0.0) return;

  // strongest in the central column and toward the lower frame (heat rises)
  float col = exp(-pow((uv.x - 0.5) / 0.30, 2.0));
  float band = smoothstep(0.05, 0.7, uv.y);
  float field = m * col * band;

  float n =
      sin(uv.y * 42.0 + uTime * 3.1) * 0.5 +
      sin(uv.y * 26.0 - uTime * 2.2 + uv.x * 8.0) * 0.5;
  uv.x += n * 0.0030 * field;
  uv.y += cos(uv.x * 33.0 + uTime * 2.0) * 0.0014 * field;
}
`;

export class HeatHazeEffect extends Effect {
  constructor() {
    super('HeatHazeEffect', fragment, {
      uniforms: new Map<string, THREE.Uniform>([
        ['uTime', new THREE.Uniform(0)],
        ['uStrength', new THREE.Uniform(0)],
      ]),
    });
  }

  update(_renderer: THREE.WebGLRenderer, _inputBuffer: THREE.WebGLRenderTarget, deltaTime: number) {
    const time = this.uniforms.get('uTime');
    const strength = this.uniforms.get('uStrength');
    if (time) time.value += deltaTime;
    if (strength) strength.value = forge.haze;
  }
}
