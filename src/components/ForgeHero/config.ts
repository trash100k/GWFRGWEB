// Brand + sequence constants for the GAELWORX forge hero.
// "Neo-Gaelic Brutalist" — anvil-black void, one ember, molten steel.

export const FORGE = {
  /** Pitch-black forge void. */
  void: '#000000',
  /** Fog tint — barely-there warm darkness for depth. */
  fog: '#070402',
  /** Signature ember. */
  ember: '#d4661a',
  /** Hot rim / spark highlight. */
  emberHot: '#ff7a1a',
  /** Cool raking key reflection. */
  steelKey: '#aebed6',
} as const;

/** Molten emissive ramp (cold → white-hot). Mirrors the GLSL heatColor(). */
export const HEAT_RAMP = ['#1a0500', '#6b2400', '#d4661a', '#ffb347', '#fff4e0'] as const;

/**
 * Act timing (seconds). The cooling act is the centerpiece and is intentionally
 * ~3s of pure, weighty cooling — do not shorten below ~2.6s.
 */
export const TIMING = {
  voidIn: 2.0, // ACT 1 — ember breathes in
  pour: 3.0, // ACT 2 — molten metal pours into blade shape
  cool: 3.0, // ACT 3 — THE cooling (centerpiece)
  mark: 1.6, // ACT 4 — lock-in + headline + spark
} as const;

export interface Branch {
  slug: string;
  label: string;
  sub?: string;
  /** sub-products shown on hover / service page */
  items?: string[];
  /** rim hue when lit */
  hue: string;
}

/** The four branches — racked blades, not cards. One forge. */
export const BRANCHES: Branch[] = [
  {
    slug: 'software',
    label: 'SOFTWARE',
    sub: 'Custom platforms',
    items: ['YardWorx', 'RepairWorx', 'SalesWorx', 'AgentWorx'],
    hue: '#d4661a',
  },
  { slug: 'voice-agents', label: 'VOICE AGENTS', sub: 'They answer. They book. They close.', hue: '#e0752a' },
  { slug: 'automations', label: 'AUTOMATIONS', sub: 'The work that runs itself.', hue: '#c85a18' },
  { slug: 'web-design', label: 'WEB DESIGN', sub: 'Sites that look forged.', hue: '#ec8a3c' },
];

export const COPY = {
  headline: 'GAELWORX',
  tagline: 'Automatic Execution.',
  sub: "Business owners don't need Artificial Intelligence.",
  cta: 'POINT THE SWORD',
  rackHeading: 'Point the sword. Pick the branch.',
} as const;
