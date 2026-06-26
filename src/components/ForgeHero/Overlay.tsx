// The DOM overlay above the forge: wordmark, tagline, sub, ember CTA, scroll
// hint, and the unmute affordance. Refs are handed to the GSAP timeline so the
// headline resolves on blade lock-in (ACT 4). Text stays legible against the
// black forge at all times (weight + shadow + a faint floor gradient).

import type { OverlayRefs } from './useForgeTimeline';
import { useForgeAudio } from './useForgeAudio';
import { COPY } from './config';

export interface OverlayProps {
  refs: OverlayRefs;
  onCta?: () => void;
}

export function Overlay({ refs, onCta }: OverlayProps) {
  const { enabled, toggle } = useForgeAudio();

  return (
    <div className="forge-overlay">
      <button
        className="forge-unmute"
        onClick={toggle}
        aria-pressed={enabled}
        aria-label={enabled ? 'Mute forge ambience' : 'Unmute forge ambience'}
        title={enabled ? 'Mute forge' : 'Unmute forge'}
      >
        <span className="forge-unmute__icon">{enabled ? '◉' : '◯'}</span>
        <span className="forge-unmute__label">{enabled ? 'FORGE ON' : 'UNMUTE'}</span>
      </button>

      <div className="forge-overlay__center">
        <h1 ref={refs.wordmark} className="forge-wordmark">
          {COPY.headline}
        </h1>
        <p ref={refs.tagline} className="forge-tagline">
          {COPY.tagline}
        </p>
        <div ref={refs.ornament} className="forge-ornament" aria-hidden>
          <span className="forge-ornament__line" />
          <svg className="forge-ornament__mark" viewBox="0 0 48 48" fill="none">
            <g stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              {[0, 120, 240].map((a) => (
                <path
                  key={a}
                  transform={`rotate(${a} 24 24)`}
                  d="M24 24 C 24 16, 33 15, 33 22 C 33 27, 27 28, 26 23"
                />
              ))}
            </g>
          </svg>
          <span className="forge-ornament__line" />
        </div>
        <p ref={refs.sub} className="forge-sub">
          {COPY.sub}
        </p>
        <div ref={refs.cta} className="forge-cta-wrap">
          <button className="forge-cta" onClick={onCta}>
            <span className="forge-cta__glow" aria-hidden />
            <span className="forge-cta__label">{COPY.cta}</span>
            <span className="forge-cta__arrow" aria-hidden>
              ↓
            </span>
          </button>
        </div>
      </div>

      <div ref={refs.scrollHint} className="forge-scrollhint" aria-hidden>
        <span className="forge-scrollhint__rule" />
        <span className="forge-scrollhint__text">SCROLL TO THE RACK</span>
      </div>
    </div>
  );
}
