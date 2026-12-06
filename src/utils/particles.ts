import { particleCount } from './handover';
import type { GlobeScheme } from './districts';

/**
 * How much of the particle budget the field may carry.
 *
 * Measured on this Mac (Chromium, SwiftShader, 1440×900, globe at z1.5, the
 * field hidden so only the wind shows): the share of canvas pixels carrying a
 * stroke is 1.1 % at 200 particles, 8.2 % at 4 200, 8.9 % at 8 000, 9.3 % at
 * 14 700 and 9.9 % at 42 000. The curve is flat above ~4 000: 42 000 buys
 * 1.7 points of coverage for ten times the work. A host that wants more can
 * pass its own count.
 */
export const PARTICLE_DENSITY = 0.15;

/**
 * Particles for a viewport: the handover budget scaled by the measured density,
 * and none at all for a visitor who prefers reduced motion.
 */
export function particleDensity(
  width: number,
  dpr: number,
  reducedMotion: boolean,
): number {
  if (reducedMotion) return 0;
  return Math.max(
    1,
    Math.round(particleCount(width, dpr, false) * PARTICLE_DENSITY),
  );
}

/**
 * The wind particles' look: thin, short, translucent, fading trails.
 *
 * The layer's own defaults (0.9 s of trail, 90 % white) read as long bright
 * streaks over a basemap; here a stroke lives a third of a second, moves at
 * half the default speed and is drawn at about half strength. Ink on a light
 * basemap, chalk on a dark one, so the flow reads on both. The lit-pixel share
 * of the whole canvas is bounded by a test (`tests/e2e/particles.spec.ts`).
 */
export function particleStyle(
  width: number,
  dpr: number,
  scheme: GlobeScheme,
): {
  count: number;
  speed: number;
  trail: number;
  fade: number;
  color: string;
} {
  return {
    count: particleDensity(width, dpr, false),
    speed: 0.5,
    trail: 0.3,
    // A stroke is drawn as colour × alpha and laid over the map: white over a
    // dark map is a strong lift at 0.275, but a dark stroke over a pale map
    // only darkens it by the same 0.3 and read as 0.7 % of the canvas against
    // 7.5 % in the dark. The ink gets more weight so both schemes read alike.
    fade: scheme === 'dark' ? 0.5 : 0.85,
    color:
      scheme === 'dark' ? 'rgba(255, 255, 255, 0.55)' : 'rgba(12, 24, 36, 0.9)',
  };
}
