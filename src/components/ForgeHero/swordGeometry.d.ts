import type { BufferGeometry } from 'three';

export interface SwordOptions {
  bladeLength?: number;
  bladeWidth?: number;
  bladeThick?: number;
  segments?: number;
  guardWidth?: number;
  guardHeight?: number;
  guardDepth?: number;
  gripLength?: number;
  gripRadius?: number;
  pommelRadius?: number;
}

export const SWORD_DEFAULTS: Required<SwordOptions>;

/** Build the merged sword BufferGeometry (blade + guard + grip + pommel). */
export function buildSwordGeometry(opts?: SwordOptions): BufferGeometry;
