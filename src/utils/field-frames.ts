import { decodeGrid } from '@geoql/maplibre-gl-weather';
import type { Grid } from '@geoql/maplibre-gl-weather';

/** The quantised cell that means "no data" in every grid. */
const NO_DATA = 255;

/**
 * Rain as a field is mostly dry: the ramp's lowest stop is near-white, so a dry
 * cell would paint the planet white. Cells under `minValue` (millimetres) are
 * set to the no-data byte, so rain shows where rain is and nothing elsewhere.
 *
 * Only a rain grid is masked: a temperature cell is never "dry", and a wind
 * component of zero is calm air, not an absence.
 */
export function maskDryRain(
  frames: readonly Grid[],
  minValue: number,
): readonly Grid[] {
  return frames.map((grid) => {
    const { meta } = grid;
    if (meta.field !== 'rain' || !(meta.scale > 0)) return grid;
    const cut = Math.ceil((minValue - meta.offset) / meta.scale);
    if (cut <= 0) return grid;
    const bytes = new Uint8Array(grid.bytes);
    let changed = false;
    for (let index = 0; index < bytes.length; index += 1) {
      if ((bytes[index] ?? NO_DATA) < cut) {
        bytes[index] = NO_DATA;
        changed = true;
      }
    }
    return changed ? decodeGrid(bytes, meta) : grid;
  });
}
