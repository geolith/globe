import { particleCount } from './handover';

/**
 * How much of the particle budget the field may carry.
 *
 * Measured on this Mac (Chromium, SwiftShader, 1440×900, globe at z1.5, the
 * field hidden so only the wind shows): the share of canvas pixels carrying a
 * stroke is 1.1 % at 200 particles, 8.2 % at 4 200, 8.9 % at 8 000, 9.3 % at
 * 14 700 and 9.9 % at 42 000. The curve is flat above ~4 000: 42 000 buys
 * 1.7 points of coverage for ten times the work. `0.15` spends 6 300 at a
 * desktop width and ~1 100 on a phone, just above the knee; the console's own
 * report (a full budget became a white sheet on a phone) is the same finding
 * from the other side. A host that wants more can pass its own count.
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
