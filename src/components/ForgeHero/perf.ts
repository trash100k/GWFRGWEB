// Capability detection + a runtime FPS guard. Drives the two graceful
// degradations required by the brief:
//   • low-power devices  → simplified postprocessing + lower mesh/texture res,
//                          but the forging sequence is KEPT.
//   • hard perf failure  → swap to a static forged-blade still.

import { useEffect, useRef } from 'react';

export function supportsWebGL2(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!canvas.getContext('webgl2');
  } catch {
    return false;
  }
}

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Coarse "this device wants the lighter path" heuristic. */
export function detectLowPower(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const cores = navigator.hardwareConcurrency ?? 8;
  return (coarse && small) || mem <= 4 || cores <= 4;
}

export interface FpsGuardOptions {
  /** average fps below this for the whole window → fail */
  threshold?: number;
  /** how long to sample before judging (ms) */
  sampleMs?: number;
  /** wait before sampling so the intro/JIT warmup doesn't count (ms) */
  warmupMs?: number;
}

/**
 * Samples real frame rate for a short window after warmup; if it stays below
 * threshold, calls onFail() once. No-op when `enabled` is false.
 */
export function useFpsGuard(enabled: boolean, onFail: () => void, options: FpsGuardOptions = {}) {
  const { threshold = 32, sampleMs = 2500, warmupMs = 4000 } = options;
  const firedRef = useRef(false);

  useEffect(() => {
    if (!enabled) return;
    let raf = 0;
    let frames = 0;
    let start = 0;
    let sampling = false;
    const warmupAt = performance.now() + warmupMs;

    const tick = (now: number) => {
      if (!sampling) {
        if (now >= warmupAt) {
          sampling = true;
          start = now;
          frames = 0;
        }
        raf = requestAnimationFrame(tick);
        return;
      }
      frames++;
      const elapsed = now - start;
      if (elapsed >= sampleMs) {
        const fps = (frames / elapsed) * 1000;
        if (fps < threshold && !firedRef.current) {
          firedRef.current = true;
          onFail();
        }
        return; // done sampling
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [enabled, onFail, threshold, sampleMs, warmupMs]);
}
