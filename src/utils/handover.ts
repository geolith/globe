/**
 * Zoom range over which the field fades out and the districts fade in. They are
 * the same two numbers on purpose: the globe is always showing one of them, and
 * a seam between the ramps would show as a flash of bare basemap.
 */
export const FIELD_FADE: readonly [number, number] = [6.5, 8];

/** The districts' half of the same handover. */
export const DISTRICT_FADE: readonly [number, number] = [6.5, 8];

/** The desktop particle count the spike measured as free on a desktop GPU. */
export const PARTICLE_CAP = 42_000;

const RAMP: readonly [number, number] = FIELD_FADE;

/**
 * Opacity of the global field at a zoom: 1 below the ramp, 0 above it, linear
 * between.
 */
export function fieldOpacity(zoom: number): number {
  const [from, to] = RAMP;
  if (zoom <= from) return 1;
  if (zoom >= to) return 0;
  return (to - zoom) / (to - from);
}

/** Opacity of the district fill at a zoom; the field's complement. */
export function districtOpacity(zoom: number): number {
  return 1 - fieldOpacity(zoom);
}

/**
 * How many particles to draw. A phone is given fewer because the fragment cost
 * is per device pixel, and a visitor who prefers reduced motion gets none.
 *
 * @param width - The map's width in CSS pixels.
 * @param dpr - The device pixel ratio the map draws at.
 */
export function particleCount(
  width: number,
  dpr: number,
  reducedMotion: boolean,
): number {
  if (reducedMotion) return 0;
  const density = width < 600 ? (dpr >= 2 ? 18 : 26) : 30;
  return Math.min(PARTICLE_CAP, Math.round(width * density));
}
