// "Scroll to forge" — the opening invitation. Visible while the forge is still
// dark, it fades out the moment the visitor starts scrubbing the sequence.

import { useEffect, useRef } from 'react';
import { COPY } from './config';
import { subscribeScroll, bump } from './scrollBus';

export interface ScrollInviteProps {
  staticMode?: boolean;
}

export function ScrollInvite({ staticMode = false }: ScrollInviteProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || staticMode) return;
    const unsub = subscribeScroll(({ progress }) => {
      // full at the very top, gone by ~10% scrolled
      el.style.opacity = String(bump(Math.max(progress, 0), 0, 0.1));
    });
    return unsub;
  }, [staticMode]);

  if (staticMode) return null;

  return (
    <div ref={ref} className="forge-invite" aria-hidden>
      <span className="forge-invite__text">{COPY.scrollHint}</span>
      <span className="forge-invite__wheel">
        <span className="forge-invite__bead" />
      </span>
    </div>
  );
}
