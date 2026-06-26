// Bakes the shared sword geometry into public/models/sword.glb.
// Run with: npm run bake:sword
//
// GLB-first pipeline: the runtime loads this baked asset; the procedural
// builder (swordGeometry.mjs) stays as the source of truth + fallback.

import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

// GLTFExporter's binary path uses Blob + FileReader; Node has Blob but not
// FileReader. Minimal polyfill so the GLB can be written headlessly.
if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class {
    onloadend = null;
    result = null;
    readAsArrayBuffer(blob) {
      blob
        .arrayBuffer()
        .then((buf) => {
          this.result = buf;
          if (this.onloadend) this.onloadend();
        })
        .catch((err) => {
          throw err;
        });
    }
  };
}

import { buildSwordGeometry } from '../src/components/ForgeHero/swordGeometry.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const outPath = resolve(__dirname, '../public/models/sword.glb');

const geometry = buildSwordGeometry();

// A plain mesh; the runtime swaps in its own CSM cooling material, so the
// material baked here only needs to be valid glTF.
const mesh = new THREE.Mesh(
  geometry,
  new THREE.MeshStandardMaterial({ color: 0x8a8f99, metalness: 1, roughness: 0.34 }),
);
mesh.name = 'GaelworxSword';

const scene = new THREE.Scene();
scene.add(mesh);

const exporter = new GLTFExporter();

const arrayBuffer = await new Promise((res, rej) => {
  exporter.parse(
    scene,
    (result) => res(result),
    (err) => rej(err),
    { binary: true, onlyVisible: true },
  );
});

await mkdir(dirname(outPath), { recursive: true });
await writeFile(outPath, Buffer.from(arrayBuffer));

const tris = geometry.index ? geometry.index.count / 3 : geometry.attributes.position.count / 3;
console.log(`✓ baked ${outPath}`);
console.log(`  vertices: ${geometry.attributes.position.count}  triangles: ${tris}`);
