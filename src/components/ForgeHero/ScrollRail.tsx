// The scroll rail: a slim vertical index of the four acts pinned to the side of
// the forge. Its fill tracks scrolljack progress and each node ignites as the
// sequence reaches it; clicking a node jumps to that act within the pin. Doubles
// as a wayfinding aid for the scroll-telling — and as a hint that there's depth
// here to discover.

import { useEffect, useRef } from 'react';
import { CHAPTERS } from './config';
import { subscribeScroll, scrollToProgress } from './scrollBus';

export interface ScrollRailProps {
  staticMode?: boolean;
}

export function ScrollRail({ staticMode = false }: ScrollRailProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (staticMode) return;
    const root = rootRef.current;
    const fill = fillRef.current;
    if (!root) return;
    const nodes = Array.from(root.querySelectorAll<HTMLElement>('.rail-node'));

    const unsub = subscribeScroll(({ progress }) => {
      if (fill) fill.style.transform = `scaleY(${progress})`;
      for (let i = 0; i < nodes.length; i++) {
        // a node is "reached" once progress passes its centre
        const reached = progress >= CHAPTERS[i].at - 0.06;
        const active = Math.abs(progress - CHAPTERS[i].at) < 0.14;
        nodes[i].classList.toggle('is-reached', reached);
        nodes[i].classList.toggle('is-active', active);
      }
    });
    return unsub;
  }, [staticMode]);

  if (staticMode) return null;

  return (
    <nav ref={rootRef} className="forge-rail" aria-label="Forge chapters">
      <span className="rail-track" aria-hidden>
        <span ref={fillRef} className="rail-fill" />
      </span>
      <ol className="rail-nodes">
        {CHAPTERS.map((c) => (
          <li key={c.id}>
            <button
              className="rail-node"
              onClick={() => scrollToProgress(c.at)}
              title={`${c.numeral} · ${c.kicker}`}
            >
              <span className="rail-node__dot" aria-hidden />
              <span className="rail-node__num">{c.numeral}</span>
              <span className="rail-node__label">{c.kicker}</span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
