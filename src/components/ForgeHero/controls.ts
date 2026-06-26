// Live, render-loop-readable control values. leva writes here (see useForgeLeva);
// useFrame readers (Blade, lights) read here without triggering React renders.

export interface ForgeControls {
  coolDuration: number;
  bloomIntensity: number;
  fogDensity: number;
  emberColor: string;
  emissiveBoost: number;
  displaceAmp: number;
  enableHaze: boolean;
  enableGrain: boolean;
}

export const controls: ForgeControls = {
  coolDuration: 3.0,
  bloomIntensity: 1.25,
  fogDensity: 0.085,
  emberColor: '#d4661a',
  emissiveBoost: 1.0,
  displaceAmp: 0.06,
  enableHaze: true,
  enableGrain: true,
};
