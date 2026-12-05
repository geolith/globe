import { decodeGrid } from '@geoql/maplibre-gl-weather';
import type { Grid } from '@geoql/maplibre-gl-weather';

/** The quantised cell that means "no data" in every grid. */
const NO_DATA = 255;
/**
 * Metres per second a byte of the speed grid stands for. FIXED: every day, run
 * and model shares it, so two days blend under one ramp and the legend never
 * moves. 0.25 m/s covers 0..63.5 m/s, above any 10 m wind the models publish.
 */
export const SPEED_SCALE = 0.25;

/** The highest byte that carries a value; 255 is no data. */
const TOP_BYTE = 254;

/**
 * The wind speed as a field of its own, from the u and v components.
 *
 * The builder publishes the two components, not a speed, and a speed is what a
 * reader sees under the particles. It is computed once per day on the client
 * (about a million cells) and quantised on the fixed {@link SPEED_SCALE}, so the
 * same field layer can draw it. `meta.field` stays a wind component: it only
 * names the ramp family.
 */
export function speedGrid(u: Grid, v: Grid): Grid {
  const total = u.bytes.length;
  const bytes = new Uint8Array(total);
  for (let index = 0; index < total; index += 1) {
    const ub = u.bytes[index] ?? NO_DATA;
    const vb = v.bytes[index] ?? NO_DATA;
    if (ub === NO_DATA || vb === NO_DATA) {
      bytes[index] = NO_DATA;
      continue;
    }
    const east = u.meta.offset + ub * u.meta.scale;
    const north = v.meta.offset + vb * v.meta.scale;
    const steps = Math.round(Math.hypot(east, north) / SPEED_SCALE);
    bytes[index] = Math.min(steps, TOP_BYTE);
  }
  return decodeGrid(bytes, { ...u.meta, scale: SPEED_SCALE, offset: 0 });
}

/**
 * The direction the wind blows FROM, in degrees clockwise from north.
 *
 * `u` is eastward and `v` northward, so a wind with a positive `u` blows
 * towards the east and comes from the west (270°).
 */
export function windFrom(u: number, v: number): number {
  const degrees = (Math.atan2(-u, -v) * 180) / Math.PI;
  return (degrees + 360) % 360;
}

const POINTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;

/** Eight compass points for a bearing. */
export function compass(degrees: number): string {
  const index = Math.round((((degrees % 360) + 360) % 360) / 45) % 8;
  return POINTS[index] ?? 'N';
}
