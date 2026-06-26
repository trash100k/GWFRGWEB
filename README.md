# GAELWORX — The Forge

> FOUR BRANCHES · ONE FORGE

The signature GAELWORX hero: a directed, cinematic sequence where the visitor
watches a sword get **forged from molten metal and cooled into brushed steel**,
then scrolls to a **rack of four blades** — the four service branches. Built to
stop a visitor cold. "Neo-Gaelic Brutalist": anvil-black void, one ember, real
forged steel.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
```

```bash
npm run build        # typecheck + production bundle
npm run preview      # serve the build
```

## The sequence

| Act | Beat | What happens |
| --- | --- | --- |
| 1 | **The Void** (0–2s) | Pitch black. A single ember breathes in. Heat-haze. |
| 2 | **The Pour** (2–5s) | Molten metal extrudes into a blade — glowing, displaced, liquid. |
| 3 | **The Cooling** (5–8s) | The centerpiece. ~3s of weighty cooling: white-hot → gold → ember → dark, liquid wobble resolving into crisp brushed PBR steel. |
| 4 | **The Mark** (8–9.5s) | Blade locks to its hero pose, a spark bursts, the headline resolves. |
| 5 | **The Rack** (scroll) | Four blades racked on the forge wall. Hover lights each rim + label; click routes to that service. |

## Stack

React 19 · TypeScript · Vite · **react-three-fiber** + **drei** ·
**@react-three/postprocessing** · **three-custom-shader-material** (the
molten→steel material) · **GSAP** (master timeline + ScrollTrigger) · **leva**
(dev controls) · react-router.

Realism comes from the renderer + shaders, not the language: WebGL2, ACES
tonemapping, PBR steel with anisotropy + a procedurally-generated brushed normal
map, a dark IBL `Environment` of `Lightformer`s so the steel *reflects the
forge*, and **emissive-only bloom** so the void stays black.

## Structure

The entire experience is one self-contained component:

```tsx
import { ForgeHero } from './components/ForgeHero';
```

```
src/components/ForgeHero/
  index.tsx          # public <ForgeHero/> — orchestrates everything
  ForgeScene.tsx     # canvas, camera, lights, fog, IBL environment
  Blade.tsx          # loads sword.glb (procedural fallback) + drives the cooling
  BladeMaterial.tsx  # CSM molten→steel material
  shaders.ts         # GLSL: noise, heat ramp, cooling front, fresnel rim
  textures.ts        # runtime-generated brushed steel maps (no asset files)
  Effects.tsx        # bloom (emissive-only) + heat-haze + vignette + grain
  Rack.tsx           # ACT 5 — the four-blade rack + routing
  Overlay.tsx        # headline / CTA / unmute (WebAudio forge rumble)
  useForgeTimeline.ts# the GSAP director (ACTS 1–4)
  forgeState.ts      # animated values read by the render loop
  perf.ts            # WebGL2 + device-tier detection, FPS guard
  config.ts          # brand copy, colours, the four branches
```

## Tuning

- **Dev controls:** open `http://localhost:5173/?dev` for the leva panel
  (cooling duration, bloom, ember colour, fog density, wobble, etc.). Hidden in
  production.
- **Swap the blade:** geometry is authored once in `swordGeometry.mjs` and baked
  with `npm run bake:sword` → `public/models/sword.glb`. Drop in a sculpted GLB
  at that path and it loads automatically (procedural is the fallback).
- **Fonts:** Cinzel (display) + Space Grotesk (UI) are self-hosted in
  `public/fonts` via `npm run fetch:fonts`. Replace the `@font-face` in
  `src/fonts.css` to use your exact licensed wordmark font.

## Performance & accessibility

- Targets 60fps on a modern laptop; baked GLB (~1.4k tris), `dpr=[1,2]`,
  mipmap bloom.
- **Low-power devices** get lower dpr, simplified postprocessing and mesh/texture
  res — but keep the full forging sequence.
- A runtime **FPS guard** falls back to a static forged-blade still on hard perf
  failure; no-WebGL2 gets a CSS poster.
- **`prefers-reduced-motion`** snaps straight to the forged result.

## Verification

`scripts/verify-shots.mjs` drives the built app in Chromium and screenshots each
act + the rack (timed off the real forge state via a `?probe` hook).
