// Shared sword geometry — the single source of truth (runtime fallback + GLB bake).
//
// V2 "Gaelic" reforge: an authentic Celtic blade.
//  • Leaf-blade (La Tène) silhouette that swells mid-blade and tapers to a point.
//  • A fullered LENTICULAR cross-section (sharp edges → broad bevels → a recessed
//    central fuller groove front and back) — the broad flats + groove host the
//    engraved knotwork/Ogham, and the groove reads as real forging.
//  • A Celtic hilt: spiral-terminal crossguard, wrapped grip, disc pommel.
//  • PLANAR UVs (u from cross-section x, v along length) so the engraving inlay
//    maps cleanly down the blade centre.
//
// Orientation: blade along -Y (origin at the crossguard, tip at -bladeLength),
// hilt along +Y, so a parent group can scale .y 0→1 to "pour" the blade out.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const SWORD_DEFAULTS = {
  bladeLength: 2.55,
  bladeWidth: 0.235,
  bladeThick: 0.06,
  segments: 110,
  guardWidth: 0.62,
  guardHeight: 0.085,
  guardDepth: 0.14,
  gripLength: 0.44,
  gripRadius: 0.05,
  pommelRadius: 0.11,
  pommelThick: 0.05,
};

// Exposed so the runtime can place pommel triskele decals etc.
export function swordMetrics(opts = {}) {
  const o = { ...SWORD_DEFAULTS, ...opts };
  const pommelY = o.guardHeight + o.gripLength + o.pommelRadius * 0.2;
  return {
    pommelY,
    pommelRadius: o.pommelRadius,
    pommelThick: o.pommelThick,
    guardY: o.guardHeight * 0.42,
    bladeLength: o.bladeLength,
    bladeWidth: o.bladeWidth,
  };
}

function buildBlade(o) {
  const { bladeLength, bladeWidth, bladeThick, segments } = o;

  // ---- profiles along v (0 = guard, 1 = tip) ----
  const widthAt = (v) => {
    const s = Math.sin(Math.pow(v, 0.8) * Math.PI); // 0 → 1 → 0 (leaf swell)
    let w = 0.58 + 0.52 * s;
    if (v > 0.86) w *= Math.max(0, 1 - (v - 0.86) / 0.14); // crisp point
    return Math.max(w, 0.0) * bladeWidth * 0.5;
  };
  const thickAt = (v) => {
    let t = 0.85 + 0.15 * (1 - v);
    if (v > 0.8) t *= Math.max(0, 1 - ((v - 0.8) / 0.2) * 0.7);
    return t * bladeThick * 0.5;
  };
  // fuller fades in after the ricasso and out before the point
  const fullerFade = (v) =>
    Math.min(
      THREE.MathUtils.smoothstep(v, 0.06, 0.15),
      1 - THREE.MathUtils.smoothstep(v, 0.66, 0.84),
    );
  const fullerHalf = (v) => widthAt(v) * 0.74 * fullerFade(v);
  const fullerDepth = (v) => bladeThick * 0.5 * 0.5 * fullerFade(v);
  const yAt = (v) => -bladeLength * v;

  // 12-point lenticular-with-fuller cross-section (closed loop, CCW from +Y)
  const sectionAt = (v) => {
    const hw = widthAt(v);
    const ht = thickAt(v);
    const fw = Math.min(fullerHalf(v), hw * 0.8);
    const fd = fullerDepth(v);
    const lip = ht - fd * 0.45;
    const ctr = ht - fd;
    return [
      [-hw, 0],
      [-fw, ht],
      [-fw * 0.5, lip],
      [0, ctr],
      [fw * 0.5, lip],
      [fw, ht],
      [hw, 0],
      [fw, -ht],
      [fw * 0.5, -lip],
      [0, -ctr],
      [-fw * 0.5, -lip],
      [-fw, -ht],
    ];
  };

  const N = 12;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let f = 0; f < N; f++) {
    const a = f;
    const b = (f + 1) % N;
    const base = positions.length / 3;
    for (let i = 0; i <= segments; i++) {
      const v = i / segments;
      const sec = sectionAt(v);
      const hw = widthAt(v) || 0.0001;
      const y = yAt(v);
      const pa = sec[a];
      const pb = sec[b];
      positions.push(pa[0], y, pa[1]);
      positions.push(pb[0], y, pb[1]);
      // planar UV: u from x across the blade width, v = 0..1 down the length
      // (tiling of engraving/brushed maps is controlled at runtime via repeat.y)
      const ua = pa[0] / (2 * hw) + 0.5;
      const ub = pb[0] / (2 * hw) + 0.5;
      uvs.push(ua, v);
      uvs.push(ub, v);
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

// A partial-torus "spiral" terminal for the crossguard.
function spiralTerminal(radius, tube) {
  const g = new THREE.TorusGeometry(radius, tube, 10, 36, Math.PI * 1.7);
  return g;
}

export function buildSwordGeometry(opts = {}) {
  const o = { ...SWORD_DEFAULTS, ...opts };
  const m = swordMetrics(o);
  const parts = [];

  // ---- blade ----
  parts.push(buildBlade(o));

  // ---- crossguard: a slim central bar with spiral terminals sweeping toward the blade ----
  const guard = new THREE.BoxGeometry(o.guardWidth * 0.74, o.guardHeight, o.guardDepth, 2, 1, 1);
  guard.translate(0, m.guardY, 0);
  parts.push(guard);

  for (const sign of [-1, 1]) {
    const sp = spiralTerminal(o.guardHeight * 0.95, o.guardHeight * 0.34);
    // lie in the X/Y plane, opening downward toward the blade
    sp.rotateZ(sign * 0.4);
    sp.translate(sign * o.guardWidth * 0.4, m.guardY - o.guardHeight * 0.1, 0);
    parts.push(sp);
  }

  // ---- grip (subtle barrel) ----
  const grip = new THREE.CylinderGeometry(o.gripRadius * 0.92, o.gripRadius, o.gripLength, 20, 4);
  grip.translate(0, o.guardHeight + o.gripLength * 0.5, 0);
  parts.push(grip);

  // ---- disc pommel (coin facing the viewer along Z) ----
  const pommel = new THREE.CylinderGeometry(o.pommelRadius, o.pommelRadius, o.pommelThick, 30);
  pommel.rotateX(Math.PI / 2);
  pommel.translate(0, m.pommelY, 0);
  parts.push(pommel);
  // small collar where grip meets pommel
  const collar = new THREE.CylinderGeometry(o.gripRadius * 1.25, o.gripRadius * 1.05, 0.04, 20);
  collar.translate(0, o.guardHeight + o.gripLength + 0.01, 0);
  parts.push(collar);

  const merged = mergeGeometries(parts, false);
  merged.computeBoundingBox();
  merged.name = 'GaelworxSword';
  return merged;
}
