// The GSAP master timeline — the director of ACTS 1–4. It tweens the forge
// state singleton (read by the render loop) plus the headline DOM, then hands
// off to scroll (ACT 5). Honors prefers-reduced-motion by snapping to the final
// forged state.

import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import gsap from 'gsap';

import { forge, setForgeFinal, setForgeStart } from './forgeState';
import { TIMING } from './config';

export interface OverlayRefs {
  wordmark: RefObject<HTMLHeadingElement | null>;
  ornament: RefObject<HTMLDivElement | null>;
  tagline: RefObject<HTMLParagraphElement | null>;
  sub: RefObject<HTMLParagraphElement | null>;
  cta: RefObject<HTMLDivElement | null>;
  scrollHint: RefObject<HTMLDivElement | null>;
}

export interface ForgeTimelineOptions {
  coolDuration?: number;
  reducedMotion?: boolean;
  onLockIn?: () => void;
}

export function useForgeTimeline(refs: OverlayRefs, opts: ForgeTimelineOptions = {}) {
  const { coolDuration = TIMING.cool, reducedMotion = false, onLockIn } = opts;
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    const els = {
      wordmark: refs.wordmark.current,
      ornament: refs.ornament.current,
      tagline: refs.tagline.current,
      sub: refs.sub.current,
      cta: refs.cta.current,
      scrollHint: refs.scrollHint.current,
    };
    const overlay = [els.wordmark, els.ornament, els.tagline, els.sub, els.cta, els.scrollHint].filter(
      Boolean,
    ) as HTMLElement[];

    // ---- reduced motion: skip the cinematic, present the forged result ----
    if (reducedMotion) {
      setForgeFinal();
      gsap.set(overlay, { opacity: 1, y: 0, filter: 'blur(0px)', clearProps: 'transform' });
      if (els.wordmark) gsap.set(els.wordmark, { letterSpacing: '0.06em' });
      onLockIn?.();
      return;
    }

    setForgeStart();
    gsap.set(overlay, { opacity: 0 });
    if (els.wordmark) gsap.set(els.wordmark, { y: 26, letterSpacing: '0.5em', filter: 'blur(14px)' });
    if (els.tagline) gsap.set(els.tagline, { y: 18 });
    if (els.sub) gsap.set(els.sub, { y: 14 });
    if (els.cta) gsap.set(els.cta, { y: 14, scale: 0.96 });
    if (els.scrollHint) gsap.set(els.scrollHint, { y: 8 });

    const tl = gsap.timeline({ defaults: { ease: 'none' }, onComplete: () => onLockIn?.() });
    tlRef.current = tl;

    // verification scrub hook (inert in prod)
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('probe')) {
      const w = window as unknown as { __tl: gsap.core.Timeline; __tlCount: number };
      w.__tl = tl;
      w.__tlCount = (w.__tlCount || 0) + 1;
    }

    // ACT 1 — THE VOID: a single ember breathes in.
    tl.to(forge, { emberPulse: 1, duration: TIMING.voidIn, ease: 'sine.inOut' }, 0);
    tl.to(forge, { haze: 1, duration: 0.6 }, 0);

    // Camera: slow dolly-in + gentle orbit across the whole forging.
    const total = TIMING.voidIn + TIMING.pour + coolDuration;
    tl.to(forge, { camDolly: 1, duration: total, ease: 'power1.inOut' }, 0);
    tl.to(forge, { camOrbit: 1, duration: total + TIMING.mark, ease: 'sine.inOut' }, 0);

    // ACT 2 — THE POUR: molten metal extrudes into the blade shape.
    tl.to(
      forge,
      { bladeReveal: 1, duration: TIMING.pour, ease: 'power2.out' },
      TIMING.voidIn,
    );
    tl.to(forge, { displace: 1, duration: 0.4 }, TIMING.voidIn); // hold full wobble

    // ACT 3 — THE COOLING: the centerpiece. ~3s of weighty, eased cooling.
    const coolStart = TIMING.voidIn + TIMING.pour;
    tl.to(forge, { cool: 1, duration: coolDuration, ease: 'power2.inOut' }, coolStart);
    tl.to(forge, { displace: 0, duration: coolDuration * 0.92, ease: 'power3.in' }, coolStart);
    tl.to(forge, { haze: 0.22, duration: coolDuration, ease: 'power1.in' }, coolStart);
    // quench steam rises mid-cool; etched knotwork keeps a living ember as it darkens.
    tl.fromTo(
      forge,
      { steam: 0 },
      { steam: 1, duration: coolDuration * 0.95, ease: 'power1.in' },
      coolStart + coolDuration * 0.22,
    );
    tl.to(forge, { knotGlow: 1, duration: coolDuration * 0.7, ease: 'power2.in' }, coolStart + coolDuration * 0.4);

    // ACT 4 — THE MARK: lock-in settle, spark burst, headline resolves.
    const markStart = coolStart + coolDuration;
    tl.to(forge, { settle: 1, duration: 0.5, ease: 'back.out(2.2)' }, markStart - 0.1);
    tl.fromTo(
      forge,
      { spark: 0 },
      { spark: 1, duration: 0.9, ease: 'power2.out' },
      markStart - 0.05,
    );
    // shockwave ripple punches out on lock-in
    tl.fromTo(forge, { shock: 0 }, { shock: 1, duration: 1.1, ease: 'power2.out' }, markStart);
    tl.to(forge, { haze: 0, duration: 1.0, ease: 'sine.out' }, markStart);
    // camera pulls back from the close cooling shot to the hero framing
    tl.to(forge, { camDolly: 0.5, duration: 1.3, ease: 'power2.inOut' }, markStart);

    if (els.wordmark) {
      tl.to(
        els.wordmark,
        {
          opacity: 1,
          y: 0,
          letterSpacing: '0.06em',
          filter: 'blur(0px)',
          duration: 0.9,
          ease: 'power3.out',
        },
        markStart,
      );
    }
    if (els.tagline)
      tl.to(els.tagline, { opacity: 1, y: 0, duration: 0.7, ease: 'power2.out' }, markStart + 0.25);
    if (els.ornament)
      tl.to(els.ornament, { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out' }, markStart + 0.4);
    if (els.sub)
      tl.to(els.sub, { opacity: 0.86, y: 0, duration: 0.6, ease: 'power2.out' }, markStart + 0.45);
    if (els.cta)
      tl.to(
        els.cta,
        { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: 'back.out(1.7)' },
        markStart + 0.6,
      );
    if (els.scrollHint)
      tl.to(els.scrollHint, { opacity: 0.7, y: 0, duration: 0.6 }, markStart + 0.9);

    return () => {
      tl.kill();
      tlRef.current = null;
    };
  }, [coolDuration, reducedMotion, refs.wordmark, refs.tagline, refs.sub, refs.cta, refs.scrollHint, onLockIn]);

  return tlRef;
}
