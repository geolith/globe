import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vite-plus/test';
import { createGlobeGrids } from '../src/composables/use-globe-grids';
import type { GlobeDataSource } from '../src/types';

/**
 * The index is the API's own file, copied byte for byte from the live gateway
 * (GFS rain, run 2026-12-04T18Z): it names the grid's origin `lon_min` and
 * `lat_max`, in snake case, and the package once read `lonMin`, so every cell
 * was drawn at an undefined place and the live field was one flat colour. A
 * test that builds its own index in the package's own spelling cannot see that.
 */
const LIVE = readFileSync(
  join(import.meta.dirname, 'fixtures', 'live-index-gfs-rain.json'),
  'utf8',
);

const SOURCE: GlobeDataSource = {
  indexUrl: (model, field) => `/fields/${model}/${field}/index.json`,
  gridUrl: (model, field, run, day) =>
    `/fields/${model}/${field}/${run}/${day}`,
};

describe('the live index contract', () => {
  const grids = createGlobeGrids({
    source: SOURCE,
    fetchJson: () => Promise.resolve(JSON.parse(LIVE) as unknown),
    // One byte per cell of the live 1440 × 721 grid: 40 mm everywhere but the
    // first row, which is dry. Bytes are 15 (× 2.66 mm = 40 mm).
    fetchBytes: () => {
      const bytes = new Uint8Array(1440 * 721).fill(15);
      bytes.fill(0, 0, 1440);
      return Promise.resolve(bytes);
    },
  });

  it('places the grid at -180, 90 as the file says', async () => {
    const frame = await grids.frame('gfs', 'rain', '2026-12-04');
    expect(frame.meta.lonMin).toBe(-180);
    expect(frame.meta.latMax).toBe(90);
    expect(frame.meta.step).toBe(0.25);
  });

  it('reads a value where the planet is, not NaN', async () => {
    const frame = await grids.frame('gfs', 'rain', '2026-12-04');
    // Delhi is inside the grid; 15 × 2.6634 mm = 39.95 mm.
    expect(frame.valueAt(77.2, 28.6)).toBeCloseTo(39.95, 1);
    // The top row (lat 90) is dry.
    expect(frame.valueAt(10, 89.9)).toBe(0);
  });

  it('keeps the source credit and licence the file carries', async () => {
    const index = await grids.index('gfs', 'rain');
    expect(index.licence).toBe('Public domain (NOAA/NWS)');
    expect(index.credit).toContain('NOAA GFS');
  });
});
