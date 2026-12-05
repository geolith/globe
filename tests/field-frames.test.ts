import { describe, expect, it } from 'vite-plus/test';
import { decodeGrid } from '@geoql/maplibre-gl-weather';
import type { Grid } from '@geoql/maplibre-gl-weather';
import { maskDryRain } from '../src/utils/field-frames';
import { areaIdOf } from '../src/utils/districts';

const rain = (bytes: number[], scale: number, offset: number): Grid =>
  decodeGrid(new Uint8Array(bytes), {
    field: 'rain',
    run: '2026-12-05T00Z',
    day: '2026-12-05',
    width: bytes.length,
    height: 1,
    lonMin: -1,
    latMax: 1,
    step: 0.25,
    scale,
    offset,
    unit: 'mm',
  });

describe('maskDryRain', () => {
  it('paints nothing where the rain is under a millimetre', () => {
    // value = byte * 0.5 mm: bytes 0,1 are 0 and 0.5 mm (dry); 2,3 are 1, 1.5.
    const [masked] = maskDryRain([rain([0, 1, 2, 3], 0.5, 0)], 1);
    expect(masked?.valueAt(-0.9, 0.9)).toBeNull();
    expect(masked?.valueAt(-0.9, 0.9)).toBeNull();
    expect(masked?.bytes[0]).toBe(255);
    expect(masked?.bytes[2]).toBe(2);
    expect(masked?.bytes[3]).toBe(3);
  });

  it('never masks a temperature grid, where zero is a value', () => {
    const tmax = decodeGrid(new Uint8Array([0, 1]), {
      field: 'tmax',
      run: '2026-12-05T00Z',
      day: '2026-12-05',
      width: 2,
      height: 1,
      lonMin: -1,
      latMax: 1,
      step: 0.25,
      scale: 0.5,
      offset: -10,
      unit: '°C',
    });
    const [kept] = maskDryRain([tmax], 1);
    expect(kept?.bytes).toEqual(new Uint8Array([0, 1]));
    expect(kept?.valueAt(-0.9, 0.9)).toBe(-10);
  });

  it('leaves the grid untouched when the cut is at or below zero', () => {
    const [kept] = maskDryRain([rain([0, 1], 1, 2)], 1);
    expect(kept?.bytes).toEqual(new Uint8Array([0, 1]));
  });
});

describe('areaIdOf', () => {
  const UUID = '3f1c2b4a-5d6e-4f70-8a9b-0c1d2e3f4a5b';

  it('reads the area UUID from the property, not the tile-local id', () => {
    expect(areaIdOf({ id: UUID })).toBe(UUID);
    expect(areaIdOf({ id: 192 })).toBeNull();
    expect(areaIdOf({})).toBeNull();
    expect(areaIdOf(null)).toBeNull();
  });
});
