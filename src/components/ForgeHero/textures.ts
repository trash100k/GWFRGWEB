// Procedurally generated brushed-steel maps — no external image assets.
// Fine longitudinal scratches run along V (the blade length), so the specular
// streak reads as forged/brushed metal rather than a flat icon.

import * as THREE from 'three';

export interface BrushedTextures {
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
}

function hash(n: number): number {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * Build a brushed normal + roughness map. Width = across the blade (U),
 * Height = along the blade (V). Each column gets a persistent scratch offset so
 * scratches are long and continuous lengthwise.
 */
export function makeBrushedTextures(width = 256, height = 1024): BrushedTextures {
  const normalData = new Uint8Array(width * height * 4);
  const roughData = new Uint8Array(width * height * 4);

  // per-column scratch intensity (long lengthwise streaks)
  const col = new Float32Array(width);
  for (let x = 0; x < width; x++) {
    // layered frequencies → mix of fine and coarse scratches
    col[x] =
      hash(x) * 0.55 +
      Math.sin(x * 0.9) * 0.18 +
      Math.sin(x * 4.3 + 1.7) * 0.12 +
      hash(x * 3.0) * 0.25;
  }

  const slope = (x: number, y: number): number => {
    const xm = (x - 1 + width) % width;
    const xp = (x + 1) % width;
    // slight lengthwise wobble so scratches aren't perfectly straight
    const wob = Math.sin(y * 0.18 + x * 0.05) * 0.04;
    return (col[xp] - col[xm]) * (1.0 + wob);
  };

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;

      // --- normal map: perturb mostly across U (x), keep strong +Z ---
      const dz = slope(x, y) * 2.2;
      let nx = -dz;
      let ny = (hash(x * 7.0 + y * 0.013) - 0.5) * 0.12; // faint lengthwise grain
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz);
      nx /= len;
      ny /= len;
      nz /= len;
      normalData[i] = Math.round((nx * 0.5 + 0.5) * 255);
      normalData[i + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      normalData[i + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      normalData[i + 3] = 255;

      // --- roughness map: scratches read as micro variation ---
      const base = 0.32;
      const r = base + (col[x] - 0.5) * 0.16 + (hash(x * 2.0 + y * 0.07) - 0.5) * 0.05;
      const rv = Math.max(0.06, Math.min(0.7, r));
      const c = Math.round(rv * 255);
      roughData[i] = c;
      roughData[i + 1] = c;
      roughData[i + 2] = c;
      roughData[i + 3] = 255;
    }
  }

  const normalMap = new THREE.DataTexture(normalData, width, height, THREE.RGBAFormat);
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.minFilter = THREE.LinearMipmapLinearFilter;
  normalMap.magFilter = THREE.LinearFilter;
  normalMap.generateMipmaps = true;
  normalMap.anisotropy = 8;
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.DataTexture(roughData, width, height, THREE.RGBAFormat);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.minFilter = THREE.LinearMipmapLinearFilter;
  roughnessMap.magFilter = THREE.LinearFilter;
  roughnessMap.generateMipmaps = true;
  roughnessMap.needsUpdate = true;

  return { normalMap, roughnessMap };
}
