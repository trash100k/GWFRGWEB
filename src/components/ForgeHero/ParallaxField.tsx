// Parallax depth field. A set of Celtic rune-glyphs and ember motes float in
// front of the forge canvas at different depths; each drifts with scroll and the
// pointer at a rate set by its depth, building real parallax separation between
// near and far. Screen-blended over the black scene so they read as light, not
// stickers. Purely decorative — driven off the scroll bus, never re-rendered.

import { useEffect, useMemo, useRef } from 'react';
import type { ReactElement } from 'react';
import { subscribeScroll } from './scrollBus';

/** A few hand-built Gaelic marks, drawn as light. */
function Triskele() {
  return (
    <svg viewBox="0 0 48 48" fill="none">
      <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        {[0, 120, 240].map((a) => (
          <path key={a} transform={`rotate(${a} 24 24)`} d="M24 24 C 24 15, 34 14, 34 22 C 34 28, 27 29, 26 23" />
        ))}
      </g>
    </svg>
  );
}

function Spiral() {
  return (
    <svg viewBox="0 0 48 48" fill="none">
      <path
        d="M24 24 m0 0 a3 3 0 1 1 5 -1 a7 7 0 1 1 -12 2 a11 11 0 1 1 19 -4"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

function Knot() {
  return (
    <svg viewBox="0 0 48 48" fill="none">
      <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none">
        <path d="M10 24 Q24 6 38 24 Q24 42 10 24Z" />
        <path d="M24 10 Q42 24 24 38 Q6 24 24 10Z" />
      </g>
    </svg>
  );
}

interface GlyphSpec {
  Comp: () => ReactElement;
  left: number; // vw
  top: number; // vh
  size: number; // px
  depth: number; // parallax multiplier (− = behind, + = in front)
  rot: number;
  hue: number; // 0..1 ember→steel
  opacity: number;
}

// A deterministic scatter (no Math.random — keeps SSR / probe stable).
const SPECS: GlyphSpec[] = [
  { Comp: Triskele, left: 12, top: 22, size: 88, depth: -0.5, rot: -12, hue: 0.1, opacity: 0.16 },
  { Comp: Knot, left: 82, top: 30, size: 120, depth: -0.8, rot: 8, hue: 0.0, opacity: 0.13 },
  { Comp: Spiral, left: 70, top: 70, size: 70, depth: 0.7, rot: 20, hue: 0.2, opacity: 0.2 },
  { Comp: Knot, left: 22, top: 74, size: 64, depth: 0.5, rot: -6, hue: 0.15, opacity: 0.18 },
  { Comp: Triskele, left: 90, top: 84, size: 52, depth: 1.1, rot: 30, hue: 0.05, opacity: 0.22 },
  { Comp: Spiral, left: 6, top: 50, size: 46, depth: 0.9, rot: -24, hue: 0.3, opacity: 0.2 },
  { Comp: Triskele, left: 48, top: 12, size: 40, depth: -1.0, rot: 14, hue: 0.0, opacity: 0.1 },
];

export interface ParallaxFieldProps {
  /** static fallback: render dim, no motion. */
  staticMode?: boolean;
  /** thin out on low-power devices. */
  low?: boolean;
}

export function ParallaxField({ staticMode = false, low = false }: ParallaxFieldProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  const specs = useMemo(() => (low ? SPECS.filter((_, i) => i % 2 === 0) : SPECS), [low]);
  const moteCount = low ? 10 : 22;

  useEffect(() => {
    const root = rootRef.current;
    if (!root || staticMode) return;
    const glyphs = Array.from(root.querySelectorAll<HTMLElement>('.pf-glyph'));
    const glow = root.querySelector<HTMLElement>('.pf-glow');

    const unsub = subscribeScroll(({ progress, px, py }) => {
      for (let i = 0; i < glyphs.length; i++) {
        const el = glyphs[i];
        const depth = specs[i].depth;
        // scroll moves far layers slowly, near layers fast (parallax)
        const sy = progress * depth * 160;
        const mx = px * depth * 26;
        const my = py * depth * 18;
        const rot = specs[i].rot + (progress - 0.5) * depth * 24;
        // glyphs ignite a little as the forge heats, then settle
        const heat = 0.55 + 0.45 * Math.sin(progress * Math.PI);
        el.style.transform = `translate3d(${mx}px, ${sy + my}px, 0) rotate(${rot}deg)`;
        el.style.opacity = String(specs[i].opacity * heat);
      }
      if (glow) {
        // the deep ember well swells through the pour + cooling, then fades
        const swell = Math.sin(Math.min(progress / 0.92, 1) * Math.PI);
        glow.style.opacity = String(0.25 + swell * 0.55);
        glow.style.transform = `translate3d(${px * -14}px, ${py * -10 + progress * 40}px, 0) scale(${0.9 + swell * 0.3})`;
      }
    });
    return unsub;
  }, [specs, staticMode]);

  return (
    <div ref={rootRef} className={`forge-parallax${staticMode ? ' is-static' : ''}`} aria-hidden>
      <div className="pf-glow" />
      <div className="pf-glyphs">
        {specs.map((s, i) => {
          const Comp = s.Comp;
          return (
            <span
              key={i}
              className="pf-glyph"
              style={{
                left: `${s.left}vw`,
                top: `${s.top}vh`,
                width: s.size,
                height: s.size,
                opacity: s.opacity,
                color: `color-mix(in srgb, var(--ember) ${100 - s.hue * 100}%, var(--steel))`,
                transform: `rotate(${s.rot}deg)`,
              }}
            >
              <Comp />
            </span>
          );
        })}
      </div>
      <div className="pf-motes">
        {Array.from({ length: moteCount }).map((_, i) => {
          // deterministic placement + per-mote animation offset
          const a = (i * 137.50776) % 100; // golden-angle scatter
          const b = (i * 71.7) % 100;
          const dur = 7 + ((i * 13) % 9);
          const delay = -((i * 1.7) % 9);
          const sz = 1.5 + ((i * 3) % 4);
          return (
            <span
              key={i}
              className="pf-mote"
              style={{
                left: `${a}vw`,
                top: `${b}vh`,
                width: sz,
                height: sz,
                animationDuration: `${dur}s`,
                animationDelay: `${delay}s`,
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
