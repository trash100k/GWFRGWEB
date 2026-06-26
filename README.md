# GAELWORX — The Forge

> FOUR BRANCHES · ONE FORGE

A **scroll-driven 3D discovery**. The visitor doesn't watch the forge — they
*work* it: the hero pins and the whole sequence is **scrolljacked**, so scrolling
forges the blade from molten metal into brushed steel. Scroll-telling chapters,
a parallax rune-field with real depth, and a chapter rail give the descent
weight. At the bottom waits **THE FOUR MARKS**: a puzzle menu the visitor has to
strike open. "Neo-Gaelic Brutalist": anvil-black void, one ember, real forged
steel.

## The discovery

| Layer | What it does |
| --- | --- |
| **Scrolljack** | The hero pins; the forge timeline is *scrubbed by scroll* (GSAP ScrollTrigger). You forge the blade by descending. |
| **Scroll-telling** | Four chapter captions (I–IV) crossfade through the acts, each with a parallax drift that reacts to the pointer. |
| **Parallax depth** | Celtic rune-glyphs + ember dust float in front of the forge at different depths, separating near from far as you scroll and move the mouse. |
| **Chapter rail** | A slim act index that fills and ignites node-by-node as you descend; click a node to jump to that act. |
| **Puzzle menu** | The four branches sleep as dormant marks. *Strike* each (click) to wake it and reveal its name; wake all four to open the forge. |

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
```

```bash
npm run build        # typecheck + production bundle
npm run preview      # serve the build
```

## The sequence (now scrubbed by scroll)

The same four acts, but the visitor scrubs them by scrolling through the pinned
hero — there's no autoplay. The brand only resolves once they reach the bottom
of the pin.

| Act | Scroll | What happens |
| --- | --- | --- |
| I | **The Dark** (~0%) | Pitch black. A single ember breathes in. Heat-haze. "Scroll to forge." |
| II | **The Pour** (~34%) | Molten metal extrudes into a blade — glowing, displaced, liquid. |
| III | **The Cooling** (~62%) | The centerpiece: white-hot → gold → ember → dark, liquid wobble resolving into crisp brushed PBR steel. |
| IV | **The Mark** (~90%) | Blade locks to its hero pose, a spark bursts, the headline resolves. |
| — | **The Four Marks** (after the pin) | The puzzle menu. Strike each dormant mark to wake it and reveal a branch; wake all four to open the forge. |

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
  index.tsx          # public <ForgeHero/> — orchestrates the scroll-driven discovery
  ForgeScene.tsx     # canvas, camera, lights, fog, IBL environment
  Blade.tsx          # loads sword.glb (procedural fallback) + drives the cooling
  BladeMaterial.tsx  # CSM molten→steel material
  shaders.ts         # GLSL: noise, heat ramp, cooling front, fresnel rim
  textures.ts        # runtime-generated brushed steel maps (no asset files)
  Effects.tsx        # bloom (emissive-only) + heat-haze + vignette + grain
  useForgeTimeline.ts# the GSAP director — pins + scrubs ACTS I–IV by scroll
  scrollBus.ts       # one rAF heartbeat: pushes scroll progress + pointer to the overlay
  Chapters.tsx       # scroll-telling captions that crossfade + parallax through the acts
  ParallaxField.tsx  # rune-glyph + ember-dust depth layers (parallax)
  ScrollRail.tsx     # the chapter rail — fills + ignites as you descend
  ScrollInvite.tsx   # "scroll to forge" opening invitation
  Rack.tsx           # THE FOUR MARKS — the puzzle menu + routing
  Overlay.tsx        # headline / CTA / unmute (WebAudio forge rumble)
  forgeState.ts      # animated values read by the render loop (incl. scroll progress)
  perf.ts            # WebGL2 + device-tier detection, FPS guard
  config.ts          # brand copy, colours, the four branches, chapters + puzzle copy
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
