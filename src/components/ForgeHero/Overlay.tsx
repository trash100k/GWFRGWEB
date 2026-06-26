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
