// Type definitions for distortion-wave/vice

import type { Effect } from './index';

/**
 * The distortion wave at sunset in 1980s Miami. Pass it as `effect`:
 * `distortionWave(card, update, { effect: vice, source: button })`.
 * Same behaviour as the wave (timing, lens, blur, sparks, every wave option): behind the front the element turns into a 1980s Miami sunset (striped sun, palm trees, reflection on the water), the front glows warm, the outline lights up in pink and turquoise neon and the sparks are warm glowing dots.
 */
export declare const vice: Effect;

/** Defaults of the vice keys: scene (0 to 1), zone (× the tail), sun (×), palms (0 to 4), neon (strength), glow (px). */
export const VICE: Readonly<{ scene: number; zone: number; sun: number; palms: number; neon: number; glow: number }>;