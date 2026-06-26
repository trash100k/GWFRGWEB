// GAELWORX — THE FORGE. A scroll-driven 3D discovery.
//
// The whole forging is now *scrolljacked*: the hero pins and the visitor scrubs
// the sequence by scrolling — ACT 1 void → ACT 2 pour → ACT 3 cooling → ACT 4
// mark — while scroll-telling chapters, a parallax rune field and a chapter rail
// give the descent depth. At the bottom waits THE FOUR MARKS: a puzzle menu the
// visitor has to strike open. 60fps target with graceful low-power + perf-fail
// fallbacks, and a no-WebGL2 static poster.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Leva } from 'leva';

import { ForgeScene } from './ForgeScene';
import { Overlay } from './Overlay';
import { Rack } from './Rack';
import { Chapters } from './Chapters';
import { ParallaxField } from './ParallaxField';
import { ScrollRail } from './ScrollRail';
import { ScrollInvite } from './ScrollInvite';
import { useForgeTimeline } from './useForgeTimeline';
import type { OverlayRefs } from './useForgeTimeline';
import { useForgeLeva } from './useForgeLeva';
import { controls } from './controls';
import { forge } from './forgeState';
import { COPY } from './config';
import { detectLowPower, prefersReducedMotion, supportsWebGL2, useFpsGuard } from './perf';

const isDev =
  import.meta.env.DEV ||
  (typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('dev'));

/** No-WebGL2 last resort: a static, on-brand poster (no canvas). */
function PosterFallback() {
  return (
    <main className="forge-root forge-poster">
      <div className="forge-poster__blade" aria-hidden />
      <div className="forge-overlay__center">
        <h1 className="forge-wordmark" style={{ opacity: 1, letterSpacing: '0.02em' }}>
          {COPY.headline}
        </h1>
        <p className="forge-tagline" style={{ opacity: 1 }}>
          {COPY.tagline}
        </p>
        <p className="forge-sub" style={{ opacity: 0.86 }}>
          {COPY.sub}
        </p>
      </div>
    </main>
  );
}

export function ForgeHero() {
  // sync leva → live controls (panel only mounts in dev)
  useForgeLeva();

  const reduced = useMemo(prefersReducedMotion, []);
  const webgl2 = useMemo(supportsWebGL2, []);
  // verification scrub: skip the FPS guard (a software renderer falsely trips it)
  const isProbe = useMemo(
    () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('probe'),
    [],
  );
  const [low] = useState(detectLowPower);
  const [failed, setFailed] = useState(false);
  const [heroActive, setHeroActive] = useState(true);

  const staticMode = reduced || failed;

  const heroSectionRef = useRef<HTMLElement>(null);
  const rackAnchorRef = useRef<HTMLDivElement>(null);

  const refs: OverlayRefs = {
    wordmark: useRef<HTMLHeadingElement>(null),
    ornament: useRef<HTMLDivElement>(null),
    tagline: useRef<HTMLParagraphElement>(null),
    sub: useRef<HTMLParagraphElement>(null),
    cta: useRef<HTMLDivElement>(null),
    scrollHint: useRef<HTMLDivElement>(null),
  };

  // scrolljack the forge: pin the hero and scrub the whole sequence by scroll.
  const scrollOpts = useMemo(
    () => (staticMode ? undefined : { triggerRef: heroSectionRef, lengthVh: 5, scrub: 1 as number }),
    [staticMode],
  );

  useForgeTimeline(refs, {
    coolDuration: controls.coolDuration,
    reducedMotion: staticMode,
    scroll: scrollOpts,
  });

  // perf guard → static fallback. Last resort only.
  useFpsGuard(webgl2 && !staticMode && !isProbe, useCallback(() => setFailed(true), []), {
    threshold: 22,
    warmupMs: 5000,
    sampleMs: 3000,
  });

  // pause the hero canvas when scrolled away (it stays pinned through the forge)
  useEffect(() => {
    const el = heroSectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver((e) => setHeroActive(e[0]?.isIntersecting ?? true), {
      rootMargin: '60px',
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const onCta = useCallback(() => {
    rackAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  // verification probe: `?probe` exposes the animated state (no UI, inert in prod)
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has('probe')) {
      (window as unknown as { __forge: typeof forge }).__forge = forge;
    }
  }, []);

  if (!webgl2) return <PosterFallback />;

  return (
    <>
      {/* leva auto-mounts a panel unless one is rendered; keep it hidden in prod */}
      <Leva collapsed hidden={!isDev} titleBar={{ title: 'GAELWORX · FORGE' }} />
      <main className="forge-root">
        <section ref={heroSectionRef} className="forge-hero">
          <div className="forge-canvas">
            <ForgeScene low={low} frozen={staticMode} active={heroActive} />
          </div>

          <ParallaxField low={low} staticMode={staticMode} />
          <Chapters staticMode={staticMode} />
          <Overlay refs={refs} onCta={onCta} />
          <ScrollInvite staticMode={staticMode} />
          <ScrollRail staticMode={staticMode} />
        </section>

        <div ref={rackAnchorRef} />
        <Rack heading={COPY.rackHeading} low={low} />
      </main>
    </>
  );
}

export default ForgeHero;
