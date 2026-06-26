// Procedurally generated maps — no external image assets.
//  • Brushed steel (longitudinal scratch normal + roughness).
//  • Celtic engraving inlay: a 3-strand knotwork braid + Ogham, with a derived
//    engrave normal map (for the blade fuller).
//  • Triskele (for the disc pommel).

import * as THREE from 'three';

export interface BrushedTextures {
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
}

export interface InlayTextures {
  /** R = engraving mask (knot/Ogham glow), used for emissive + roughness. */
  mask: THREE.CanvasTexture;
  /** engraved depth normal map */
  normal: THREE.CanvasTexture;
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

// ----------------------------------------------------------------------------
// Celtic engraving
// ----------------------------------------------------------------------------

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

/** Build a tangent-space normal map from a canvas luminance height field. */
function normalFromCanvas(
  src: CanvasRenderingContext2D,
  w: number,
  h: number,
  strength: number,
): THREE.CanvasTexture {
  const img = src.getImageData(0, 0, w, h).data;
  const height = (x: number, y: number) => {
    const xi = (x + w) % w;
    const yi = (y + h) % h;
    return img[(yi * w + xi) * 4] / 255;
  };
  const [c, ctx] = makeCanvas(w, h);
  const out = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (height(x + 1, y) - height(x - 1, y)) * strength;
      const dy = (height(x, y + 1) - height(x, y - 1)) * strength;
      let nx = -dx;
      let ny = -dy;
      let nz = 1;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len;
      ny /= len;
      nz /= len;
      const i = (y * w + x) * 4;
      out.data[i] = (nx * 0.5 + 0.5) * 255;
      out.data[i + 1] = (ny * 0.5 + 0.5) * 255;
      out.data[i + 2] = (nz * 0.5 + 0.5) * 255;
      out.data[i + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Celtic inlay for the blade fuller: a 3-strand knotwork braid woven down the
 * centre, with Ogham tick-marks flanking it. Tileable vertically.
 */
export function makeInlayTextures(w = 160, h = 1280): InlayTextures {
  const [canvas, ctx] = makeCanvas(w, h);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, w, h);

  const cx = w / 2;
  const A = w * 0.12; // braid amplitude
  const P = h / 6; // vertical period
  const lwDark = w * 0.135;
  const lwLite = w * 0.075;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const strandX = (y: number, k: number) => cx + A * Math.sin((2 * Math.PI * y) / P + (k * 2 * Math.PI) / 3);

  // ---- Ogham: faint stem + flanking ticks (drawn first, ends poke past braid) ----
  ctx.strokeStyle = 'rgba(150,150,150,0.55)';
  ctx.lineWidth = w * 0.02;
  ctx.beginPath();
  ctx.moveTo(cx, 0);
  ctx.lineTo(cx, h);
  ctx.stroke();
  const ogStep = h / 22;
  for (let i = 0; i < 22; i++) {
    const y = i * ogStep + ogStep * 0.5;
    const n = (i % 5) + 1;
    const side = i % 3; // 0: right, 1: left, 2: across
    const reach = A * 1.7;
    ctx.lineWidth = w * 0.028;
    for (let s = 0; s < n; s++) {
      const yy = y + (s - (n - 1) / 2) * (w * 0.05);
      ctx.beginPath();
      if (side === 2) {
        ctx.moveTo(cx - reach, yy);
        ctx.lineTo(cx + reach, yy);
      } else if (side === 0) {
        ctx.moveTo(cx, yy);
        ctx.lineTo(cx + reach, yy);
      } else {
        ctx.moveTo(cx - reach, yy);
        ctx.lineTo(cx, yy);
      }
      ctx.stroke();
    }
  }

  // ---- 3-strand braid, drawn in slices with rotating draw order → over/under ----
  const sliceH = P / 2;
  const drawStrand = (k: number, y0: number, y1: number, lw: number, color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.beginPath();
    for (let y = y0 - 2; y <= y1 + 2; y += 3) {
      const x = strandX(y, k);
      if (y === y0 - 2) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  };
  const slices = Math.ceil(h / sliceH) + 1;
  for (let s = 0; s < slices; s++) {
    const y0 = s * sliceH;
    const y1 = y0 + sliceH;
    for (let k = 0; k < 3; k++) drawStrand(k, y0, y1, lwDark, '#0a0a0a'); // dark outlines
    const order = [s % 3, (s + 1) % 3, (s + 2) % 3]; // rotate which strand is on top
    for (const k of order) drawStrand(k, y0, y1, lwLite, '#ffffff'); // glowing strands
  }

  const mask = new THREE.CanvasTexture(canvas);
  mask.colorSpace = THREE.NoColorSpace;
  mask.wrapS = THREE.ClampToEdgeWrapping;
  mask.wrapT = THREE.RepeatWrapping;
  mask.needsUpdate = true;

  const normal = normalFromCanvas(ctx, w, h, 2.4);
  return { mask, normal };
}

/** Triskele (triple spiral) emissive mask for the disc pommel. */
export function makeTriskeleTexture(size = 256): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, size, size);
  ctx.translate(size / 2, size / 2);
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = size * 0.05;

  const R = size * 0.4;
  for (let a = 0; a < 3; a++) {
    ctx.save();
    ctx.rotate((a * 2 * Math.PI) / 3);
    ctx.beginPath();
    // a spiral arm curling inward
    for (let t = 0; t <= 1.0001; t += 0.02) {
      const ang = t * Math.PI * 1.9;
      const r = R * (1 - t * 0.82);
      const x = Math.cos(ang) * r;
      const y = Math.sin(ang) * r - R * 0.42;
      if (t === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}
