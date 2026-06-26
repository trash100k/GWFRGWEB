// Shared sword geometry definition — the single source of truth.
// Imported by BOTH the runtime fallback (Blade.tsx) and the GLB bake script
// (scripts/build-sword-glb.mjs), so the procedural blade and the baked asset
// are guaranteed identical.
//
// Orientation: blade lies along -Y (origin at the crossguard, tip at -bladeLength),
// handle along +Y. This lets a parent group scale .y from ~0 -> 1 during ACT 2 so
// the blade appears to extrude/pour out of the guard.
//
// Blade cross-section is a diamond (sharp left/right cutting edges + central ridge
// front and back) that tapers to a point. Each of the 4 facets is built with its
// own vertices so normals stay crisp at the edges/ridges (a real forged look,
// not a smooth toy).

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const SWORD_DEFAULTS = {
  bladeLength: 2.55,
  bladeWidth: 0.21,
  bladeThick: 0.055,
  segments: 80,
  guardWidth: 0.54,
  guardHeight: 0.075,
  guardDepth: 0.13,
  gripLength: 0.46,
  gripRadius: 0.045,
  pommelRadius: 0.072,
};

function buildBlade({ bladeLength, bladeWidth, bladeThick, segments }) {
  const positions = [];
  const uvs = [];
  const indices = [];

  // taper profiles along v (0 = guard, 1 = tip)
  const widthAt = (v) => {
    const taperStart = 0.78;
    let w;
    if (v < taperStart) w = 1.0 - 0.05 * v; // subtle distal taper
    else w = (1.0 - 0.05 * taperStart) * (1.0 - (v - taperStart) / (1.0 - taperStart));
    return Math.max(w, 0.0) * bladeWidth;
  };
  const thickAt = (v) => {
    const taperStart = 0.6;
    let t = v < taperStart ? 1.0 : 1.0 - (v - taperStart) / (1.0 - taperStart);
    return Math.max(t, 0.0) * bladeThick * (0.72 + 0.28 * (1.0 - v));
  };
  const yAt = (v) => -bladeLength * v;

  // four diamond cross-section points in the X (width) / Z (thickness) plane
  const cs = (v) => {
    const w = widthAt(v) * 0.5;
    const t = thickAt(v) * 0.5;
    return [
      [-w, 0], // 0 left edge
      [0, t], // 1 front ridge
      [w, 0], // 2 right edge
      [0, -t], // 3 back ridge
    ];
  };

  const faces = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 0],
  ];

  for (let f = 0; f < faces.length; f++) {
    const [a, b] = faces[f];
    const base = positions.length / 3;
    for (let i = 0; i <= segments; i++) {
      const v = i / segments;
      const pts = cs(v);
      const y = yAt(v);
      const pa = pts[a];
      const pb = pts[b];
      positions.push(pa[0], y, pa[1]);
      positions.push(pb[0], y, pb[1]);
      // U spans the facet; V runs the blade length (so brushed grain streaks lengthwise)
      uvs.push(0.0, v * 6.0);
      uvs.push(1.0, v * 6.0);
    }
    for (let i = 0; i < segments; i++) {
      const r0 = base + i * 2;
      const r1 = base + (i + 1) * 2;
      indices.push(r0, r0 + 1, r1 + 1);
      indices.push(r0, r1 + 1, r1);
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

export function buildSwordGeometry(opts = {}) {
  const o = { ...SWORD_DEFAULTS, ...opts };
  const parts = [];

  parts.push(buildBlade(o));

  // crossguard — a slightly tapered bar at the blade/handle junction
  const guard = new THREE.BoxGeometry(o.guardWidth, o.guardHeight, o.guardDepth, 2, 1, 1);
  guard.translate(0, o.guardHeight * 0.42, 0);
  parts.push(guard);

  // grip
  const grip = new THREE.CylinderGeometry(o.gripRadius * 0.86, o.gripRadius, o.gripLength, 18, 1);
  grip.translate(0, o.guardHeight + o.gripLength * 0.5, 0);
  parts.push(grip);

  // pommel
  const pommel = new THREE.SphereGeometry(o.pommelRadius, 22, 16);
  pommel.translate(0, o.guardHeight + o.gripLength + o.pommelRadius * 0.55, 0);
  parts.push(pommel);

  const merged = mergeGeometries(parts, false);
  merged.computeBoundingBox();
  merged.name = 'GaelworxSword';
  return merged;
}
