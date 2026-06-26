// Heat-haze: a screen-space UV-distortion postprocessing effect that shimmers
// the central column where the hot metal sits, and decays as the blade cools.
// Strength is read from the forge state singleton each frame (no React).

import { Effect } from 'postprocessing';
import * as THREE from 'three';
import { forge } from './forgeState';
import { controls } from './controls';

const fragment = /* glsl */ `
uniform float uTime;
uniform float uStrength;
uniform float uShock;

void mainUv(inout vec2 uv) {
  // ---- heat shimmer ----
  float m = smoothstep(0.0, 0.4, uStrength);
  if (m > 0.0) {
    float col = exp(-pow((uv.x - 0.5) / 0.30, 2.0));
    float band = smoothstep(0.05, 0.7, uv.y);
    float field = m * col * band;
    float n =
        sin(uv.y * 42.0 + uTime * 3.1) * 0.5 +
        sin(uv.y * 26.0 - uTime * 2.2 + uv.x * 8.0) * 0.5;
    uv.x += n * 0.0030 * field;
    uv.y += cos(uv.x * 33.0 + uTime * 2.0) * 0.0014 * field;
  }

  // ---- lock-in shockwave: a single ring expanding from centre ----
  if (uShock > 0.001 && uShock < 0.999) {
    vec2 c = uv - 0.5;
    float r = length(c);
    float env = sin(uShock * 3.14159);
    float ring = sin(r * 26.0 - uShock * 22.0);
    float band = smoothstep(0.22, 0.0, abs(r - uShock * 0.72));
    uv += normalize(c + 1e-5) * ring * 0.016 * env * band;
  }
}
`;

export class HeatHazeEffect extends Effect {
  constructor() {
    super('HeatHazeEffect', fragment, {
      uniforms: new Map<string, THREE.Uniform>([
        ['uTime', new THREE.Uniform(0)],
        ['uStrength', new THREE.Uniform(0)],
        ['uShock', new THREE.Uniform(0)],
      ]),
    });
  }

  update(_renderer: THREE.WebGLRenderer, _inputBuffer: THREE.WebGLRenderTarget, deltaTime: number) {
    const time = this.uniforms.get('uTime');
    const strength = this.uniforms.get('uStrength');
    const shock = this.uniforms.get('uShock');
    if (time) time.value += deltaTime;
    if (strength) strength.value = controls.enableHaze ? forge.haze : 0;
    if (shock) shock.value = forge.shock;
  }
}
