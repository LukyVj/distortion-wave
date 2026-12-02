// Type definitions for distortion-wave/vice

import type { Effect } from './index';

/**
 * The distortion wave in neon. Pass it as `effect`:
 * `distortionWave(card, update, { effect: vice, source: button })`.
 * Same behaviour as the wave (timing, lens, blur, sparks, every wave option): the front is a neon tube with a white-hot core, the content dims behind it with scanlines and a synthwave grid, the outline lights up like a neon sign that sometimes flickers, and the sparks are glowing stars. Default a pink, violet, cyan and orange palette.
 */
export declare const vice: Effect;

/** Defaults of the vice keys: tube, glow, cell (px), grid, sign, flicker, scanlines (strength, 0 = off). */
export const VICE: Readonly<{ tube: number; glow: number; grid: number; cell: number; sign: number; flicker: number; scanlines: number }>;
