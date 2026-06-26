// Scroll-telling captions. As the forge scrubs by, each chapter's caption rises
// into view, peaks at its `at` progress, then sinks away — with a parallax drift
// that reacts to the pointer for depth. All driven imperatively off the scroll
// bus (no React renders per frame).

import { useEffect, useRef } from 'react';
import { CHAPTERS } from './config';
import { subscribeScroll, bump } from './scrollBus';

export interface ChaptersProps {
  /** static fallback (reduced motion / perf fail): pin the final chapter, lit. */
  staticMode?: boolean;
}

export function Chapters({ staticMode = false }: ChaptersProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const items = Array.from(root.querySelectorAll<HTMLElement>('.chapter'));

    if (staticMode) {
      items.forEach((el, i) => {
        const last = i === items.length - 1;
        el.style.opacity = last ? '1' : '0';
        el.style.transform = 'translate3d(0,0,0)';
      });
      return;
    }

    // half-width of each caption's visibility window
    const HALF = 0.16;

    const unsub = subscribeScroll(({ progress, px, py }) => {
      for (let i = 0; i < items.length; i++) {
        const el = items[i];
        const at = CHAPTERS[i].at;
        const v = bump(progress, at, HALF);
        el.style.opacity = String(v);
        // parallax: caption drifts up as the act passes, plus pointer depth.
        const drift = (progress - at) * 220; // px, scroll-linked
        const depth = (i % 2 === 0 ? 1 : -1) * 18; // alternate layers
        const x = px * depth;
        const y = -drift + py * depth * 0.6;
        const scale = 0.96 + v * 0.04;
        el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
        el.style.pointerEvents = 'none';
        el.style.filter = `blur(${(1 - v) * 6}px)`;
      }
    });
    return unsub;
  }, [staticMode]);

  return (
    <div ref={rootRef} className="forge-chapters" aria-hidden>
      {CHAPTERS.map((c) => (
        <figure key={c.id} className="chapter">
          <span className="chapter__numeral">{c.numeral}</span>
          <figcaption className="chapter__body">
            <span className="chapter__kicker">{c.kicker}</span>
            <span className="chapter__line">{c.line}</span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
