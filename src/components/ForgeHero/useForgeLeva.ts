// leva controls → synced into the live `controls` module each render. The panel
// itself is only mounted in dev (see ForgeHero), so production stays clean.

import { useControls } from 'leva';
import { controls } from './controls';

export function useForgeLeva() {
  const values = useControls(
    'FORGE',
    {
      coolDuration: { value: 3.0, min: 1.5, max: 6, step: 0.1, label: 'cooling (s)' },
      bloomIntensity: { value: 1.25, min: 0, max: 3, step: 0.05, label: 'bloom' },
      emberColor: { value: '#d4661a', label: 'ember' },
      fogDensity: { value: 0.085, min: 0, max: 0.2, step: 0.005, label: 'fog' },
      emissiveBoost: { value: 1.0, min: 0.3, max: 2.5, step: 0.05, label: 'emissive' },
      displaceAmp: { value: 0.06, min: 0, max: 0.15, step: 0.005, label: 'wobble' },
      enableHaze: { value: true, label: 'heat haze' },
      enableGrain: { value: true, label: 'film grain' },
    },
    { collapsed: true },
  );

  // keep the render-loop-readable module in sync
  controls.coolDuration = values.coolDuration;
  controls.bloomIntensity = values.bloomIntensity;
  controls.fogDensity = values.fogDensity;
  controls.emberColor = values.emberColor;
  controls.emissiveBoost = values.emissiveBoost;
  controls.displaceAmp = values.displaceAmp;
  controls.enableHaze = values.enableHaze;
  controls.enableGrain = values.enableGrain;

  return values;
}
