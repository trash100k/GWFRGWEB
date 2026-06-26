// A tiny module-level store of animated values.
//
// The GSAP master timeline tweens these numbers directly (no React re-renders),
// and the r3f render loop copies them into material/effect uniforms each frame.
// This keeps the 60fps animation entirely off the React reconciler.

export interface ForgeState {
  /** 0 = molten liquid, 1 = fully cooled brushed steel. THE centerpiece value. */
  cool: number;
  /** 0..1 vertex-displacement (liquid wobble) amplitude — decays to 0 as it cools. */
  displace: number;
  /** 0..1 blade extrude/pour progress (drives reveal group scale.y in ACT 2). */
  bladeReveal: number;
  /** 0..1 ember key light breathing (ACT 1). */
  emberPulse: number;
  /** 0..1 spark-burst envelope on lock-in (ACT 4). */
  spark: number;
  /** 0..1 heat-haze post strength near the hot metal. */
  haze: number;
  /** small settle rotation offset applied on lock-in (radians). */
  settle: number;
  /** 0..1 residual ember glow lingering in the etched knotwork once cold. */
  knotGlow: number;
  /** 0..1 quench-steam burst envelope at the cooling moment. */
  steam: number;
  /** 0..1 shockwave-ripple envelope fired on lock-in. */
  shock: number;
  /** 0..1 camera dolly-in progress through the acts. */
  camDolly: number;
  /** small camera orbit angle (radians) for parallax. */
  camOrbit: number;
  /** 0..1 overall scrolljack progress (written by the master ScrollTrigger). */
  scroll: number;
}

export const forge: ForgeState = {
  cool: 0,
  displace: 0,
  bladeReveal: 0,
  emberPulse: 0,
  spark: 0,
  haze: 0,
  settle: 0,
  knotGlow: 0,
  steam: 0,
  shock: 0,
  camDolly: 0,
  camOrbit: 0,
  scroll: 0,
};

/** Snap straight to the final forged state (reduced-motion / perf fallback). */
export function setForgeFinal(): void {
  forge.cool = 1;
  forge.displace = 0;
  forge.bladeReveal = 1;
  forge.emberPulse = 1;
  forge.spark = 0;
  forge.haze = 0;
  forge.settle = 0;
  forge.knotGlow = 1;
  forge.steam = 0;
  forge.shock = 0;
  forge.camDolly = 0.5;
  forge.camOrbit = 0.5;
  forge.scroll = 1;
}

/** Reset to the pitch-black void (sequence start). */
export function setForgeStart(): void {
  forge.cool = 0;
  forge.displace = 1;
  forge.bladeReveal = 0;
  forge.emberPulse = 0;
  forge.spark = 0;
  forge.haze = 1;
  forge.settle = 0;
  forge.knotGlow = 0;
  forge.steam = 0;
  forge.shock = 0;
  forge.camDolly = 0;
  forge.camOrbit = 0;
  forge.scroll = 0;
}
