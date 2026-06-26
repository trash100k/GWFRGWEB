// One rAF heartbeat for the whole scroll-telling layer.
//
// The master ScrollTrigger writes overall progress into forge.scroll; this bus
// reads it (plus a smoothed pointer) once per frame and pushes a single state
// object to every subscriber. Chapters, the parallax field and the scroll rail
// all ride this — so the entire narrative overlay animates imperatively, off the
// React reconciler, exactly like the rest of the forge.

import { forge } from './forgeState';

export interface ScrollFrame {
  /** 0..1 scrolljack progress through the forge sequence. */
  progress: number;
  /** smoothed pointer, -1..1 on each axis. */
  px: number;
  py: number;
  /** viewport height in px (cached per frame). */
  vh: number;
}

type Sub = (f: ScrollFrame) => void;

const subs = new Set<Sub>();
let started = false;

// raw + smoothed pointer
let rawX = 0;
let rawY = 0;
let px = 0;
let py = 0;

// the live span of the master pin, so the rail can jump to an act.
const pin = { start: 0, length: 0, active: false };

export function setPinSpan(start: number, length: number): void {
  pin.start = start;
  pin.length = length;
  pin.active = length > 0;
}

/** Scroll the window to a given progress (0..1) within the pinned forge range. */
export function scrollToProgress(progress: number, smooth = true): void {
  if (typeof window === 'undefined') return;
  const p = Math.max(0, Math.min(1, progress));
  const top = pin.active ? pin.start + p * pin.length : 0;
  window.scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' });
}

function loop() {
  // critically-damped-ish pointer easing
  px += (rawX - px) * 0.06;
  py += (rawY - py) * 0.06;
  const frame: ScrollFrame = {
    progress: forge.scroll,
    px,
    py,
    vh: window.innerHeight,
  };
  for (const s of subs) s(frame);
  requestAnimationFrame(loop);
}

function start() {
  if (started || typeof window === 'undefined') return;
  started = true;
  window.addEventListener(
    'pointermove',
    (e) => {
      rawX = (e.clientX / window.innerWidth) * 2 - 1;
      rawY = (e.clientY / window.innerHeight) * 2 - 1;
    },
    { passive: true },
  );
  requestAnimationFrame(loop);
}

export function subscribeScroll(fn: Sub): () => void {
  start();
  subs.add(fn);
  return () => {
    subs.delete(fn);
  };
}

/** Smooth bump: 1 at `center`, easing to 0 at +/- `half`. */
export function bump(progress: number, center: number, half: number): number {
  const d = Math.abs(progress - center) / half;
  if (d >= 1) return 0;
  const t = 1 - d;
  return t * t * (3 - 2 * t); // smoothstep
}
