// Optional low forge-rumble, generated entirely in WebAudio (filtered brown
// noise) so there's no audio asset to ship. Muted by default; the unmute
// affordance creates/resumes the context on the user gesture (autoplay-safe).

import { useCallback, useEffect, useRef, useState } from 'react';

export function useForgeAudio() {
  const [enabled, setEnabled] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const srcRef = useRef<AudioBufferSourceNode | null>(null);

  const ensureGraph = useCallback(() => {
    if (ctxRef.current) return ctxRef.current;
    const AC: typeof AudioContext =
      window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();

    // ~3s of brown noise, looped
    const len = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 140;

    const lp2 = ctx.createBiquadFilter();
    lp2.type = 'lowpass';
    lp2.frequency.value = 320;

    const gain = ctx.createGain();
    gain.gain.value = 0;

    src.connect(lp).connect(lp2).connect(gain).connect(ctx.destination);
    src.start();

    ctxRef.current = ctx;
    gainRef.current = gain;
    srcRef.current = src;
    return ctx;
  }, []);

  const toggle = useCallback(async () => {
    const ctx = ensureGraph();
    if (ctx.state === 'suspended') await ctx.resume();
    const gain = gainRef.current!;
    const next = !enabled;
    const now = ctx.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.linearRampToValueAtTime(next ? 0.22 : 0.0001, now + 0.6);
    setEnabled(next);
  }, [enabled, ensureGraph]);

  useEffect(() => {
    return () => {
      srcRef.current?.stop();
      ctxRef.current?.close();
    };
  }, []);

  return { enabled, toggle };
}
