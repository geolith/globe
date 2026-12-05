import { describe, expect, it } from 'vite-plus/test';
import { decodeGrid } from '@geoql/maplibre-gl-weather';
import type { GridMeta } from '@geoql/maplibre-gl-weather';
import { legendFor, valuePalette } from '../src/utils/ramps';

/**
 * Expected values are written from the design brief, not computed by the code
 * under test: a 10 mm day is clearly blue, a drizzle is faint, dry is absent;
 * −20 °C is cold-coloured and +35 °C is hot-coloured.
 */
const parse = (stop: string) => ({
  r: Number.parseInt(stop.slice(1, 3), 16),
  g: Number.parseInt(stop.slice(3, 5), 16),
  b: Number.parseInt(stop.slice(5, 7), 16),
  a: Number.parseInt(stop.slice(7, 9) || 'ff', 16),
});

const meta = (
  field: GridMeta['field'],
  scale: number,
  offset: number,
): GridMeta => ({
  field,
  run: '2026-12-04T12Z',
  day: '2026-12-04',
  width: 4,
  height: 1,
  lonMin: -180,
  latMax: 90,
  step: 90,
  scale,
  offset,
  unit: field === 'rain' ? 'mm' : field === 'tmax' ? '°C' : 'm/s',
});

/** The byte that holds a value on a grid with this scale and offset. */
const byteOf = (value: number, scale: number, offset: number): number =>
  Math.round((value - offset) / scale);

describe('valuePalette', () => {
  // The real GFS rain grid of 4 Dec 2026: 2.66 mm per byte, offset 0. On a
  // linear byte→colour map every ordinary rain day sat in the first 5 % of the
  // ramp: pale blue, the "no rain colour" the owner reported.
  const rain = valuePalette(meta('rain', 2.6633858, 0));
  const at = (value: number) =>
    parse(rain[byteOf(value, 2.6633858, 0)] ?? '#00000000');

  it('has one stop per byte, so a byte is a colour and nothing is resampled', () => {
    expect(rain).toHaveLength(256);
  });

  it('leaves a dry cell transparent', () => {
    expect(at(0).a).toBe(0);
  });

  it('draws a 10 mm day as a strong blue, not a pale wash', () => {
    const ten = at(10.65); // byte 4
    expect(ten.b).toBeGreaterThan(ten.r + 60);
    expect(ten.a).toBeGreaterThanOrEqual(0x90);
    expect(ten.r + ten.g + ten.b).toBeLessThan(450);
  });

  it('gets darker and more opaque as the rain gets heavier', () => {
    const light = at(2.66);
    const heavy = at(42.6);
    expect(heavy.a).toBeGreaterThan(light.a);
    expect(heavy.r + heavy.g + heavy.b).toBeLessThan(
      light.r + light.g + light.b,
    );
  });

  it('keeps a fine scale distinct too (ECMWF, 1.5 mm per byte)', () => {
    const fine = valuePalette(meta('rain', 1.51098, 0));
    const five = parse(fine[byteOf(5, 1.51098, 0)] ?? '#00000000');
    const one = parse(fine[byteOf(1.5, 1.51098, 0)] ?? '#00000000');
    expect(five.a).toBeGreaterThan(one.a);
  });
});

describe('valuePalette for temperature', () => {
  const grid = meta('tmax', 0.3786, -48.897);
  const temperature = valuePalette(grid);
  const at = (value: number) =>
    parse(temperature[byteOf(value, 0.3786, -48.897)] ?? '#00000000');

  it('draws −20 °C cold and +35 °C hot', () => {
    const cold = at(-20);
    const hot = at(35);
    expect(cold.b).toBeGreaterThan(cold.r + 40);
    expect(hot.r).toBeGreaterThan(hot.b + 80);
  });

  it('draws 14 °C as a soft yellow-green, the neutral middle', () => {
    const mild = at(14);
    expect(mild.r).toBeGreaterThan(190);
    expect(mild.g).toBeGreaterThan(190);
    expect(mild.b).toBeLessThan(170);
  });

  it('is opaque enough to read on a dark and a light basemap', () => {
    expect(at(10).a).toBeGreaterThanOrEqual(0xa0);
    expect(at(10).a).toBeLessThanOrEqual(0xd0);
  });
});

describe('valuePalette for wind speed', () => {
  const speed = valuePalette(meta('wind-u', 0.2, 0));
  const at = (value: number) => parse(speed[byteOf(value, 0.2, 0)] ?? '#0000');

  it('stays subtle under the particles: never more than 70 % opaque', () => {
    for (const value of [0, 5, 10, 20, 30, 40]) {
      expect(at(value).a).toBeLessThanOrEqual(0xb3);
    }
  });

  it('is clear in calm air and visible in a gale', () => {
    expect(at(0).a).toBeLessThanOrEqual(0x10);
    expect(at(25).a).toBeGreaterThanOrEqual(0x60);
  });
});

describe('legendFor', () => {
  it('reads rain in mm per day with ticks the ramp really has', () => {
    const legend = legendFor('rain', 'mm');
    expect(legend.unit).toBe('mm/day');
    expect(legend.ticks.map((tick) => tick.label)).toEqual([
      '1',
      '5',
      '10',
      '20',
      '40',
      '80+',
    ]);
    // Ticks are ordered along the bar.
    const positions = legend.ticks.map((tick) => tick.at);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    expect(positions[0]).toBeGreaterThanOrEqual(0);
    expect(positions.at(-1)).toBeLessThanOrEqual(1);
  });

  it('reads temperature in the index unit, cold to hot', () => {
    const legend = legendFor('tmax', '°C');
    expect(legend.unit).toBe('°C');
    expect(legend.ticks[0]?.label).toBe('−30');
    expect(legend.ticks.at(-1)?.label).toBe('45');
    const first = parse(legend.stops[0]?.color ?? '#000000');
    const last = parse(legend.stops.at(-1)?.color ?? '#000000');
    expect(first.b).toBeGreaterThan(first.r);
    expect(last.r).toBeGreaterThan(last.b);
  });

  it('is built for a decoded grid too', () => {
    const grid = decodeGrid(
      new Uint8Array([0, 1, 2, 3]),
      meta('rain', 2.66, 0),
    );
    expect(legendFor(grid.meta.field, grid.meta.unit).unit).toBe('mm/day');
  });
});
