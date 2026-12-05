/**
 * Deterministic field grids for the fixture, written the way the builder writes
 * them: linear 8-bit over the run's own range, byte 255 = no data. Two models
 * describe one planet with different storms and a different warm bias, so a
 * test can tell them apart by construction: the storms of `ecmwf-ifs` sit 6°
 * east and 25 % heavier than the storms of `gfs`, and its air is 1.5 °C warmer.
 */
export const WIDTH = 360;
export const HEIGHT = 181;
export const DAYS = [
  '2026-12-04',
  '2026-12-05',
  '2026-12-06',
  '2026-12-07',
  '2026-12-08',
  '2026-12-09',
  '2026-12-10',
] as const;

type Model = 'gfs' | 'ecmwf-ifs';
type Field = 'rain' | 'tmax' | 'tmin' | 'wind-u' | 'wind-v';

interface Storm {
  readonly lon: number;
  readonly lat: number;
  readonly radius: number;
  readonly mm: number;
}

/** A few named systems, drifting east one degree a day. */
const STORMS: readonly Storm[] = [
  { lon: -80, lat: 35, radius: 9, mm: 40 },
  { lon: 80, lat: 15, radius: 12, mm: 60 },
  { lon: 10, lat: 50, radius: 8, mm: 25 },
  { lon: 140, lat: -20, radius: 10, mm: 35 },
  { lon: -60, lat: -10, radius: 11, mm: 55 },
];

const NO_DATA = 255;

const lonOf = (col: number): number => -180 + col;
const latOf = (row: number): number => 90 - row;

function value(
  model: Model,
  field: Field,
  day: number,
  lon: number,
  lat: number,
): number {
  const shift = model === 'ecmwf-ifs' ? 6 : 0;
  const heavy = model === 'ecmwf-ifs' ? 1.25 : 1;
  if (field === 'rain') {
    let mm =
      6 * Math.exp(-(((lat - 5) / 7) ** 2)) * (0.6 + 0.4 * Math.sin(lon / 25));
    for (const storm of STORMS) {
      const dLon = Math.min(
        Math.abs(lon - (storm.lon + shift + day)),
        360 - Math.abs(lon - (storm.lon + shift + day)),
      );
      const d2 = dLon ** 2 + (lat - storm.lat) ** 2;
      mm += storm.mm * heavy * Math.exp(-d2 / (2 * storm.radius ** 2));
    }
    return mm;
  }
  if (field === 'tmax' || field === 'tmin') {
    const bias = model === 'ecmwf-ifs' ? 1.5 : 0;
    const base = 31 - 0.62 * Math.abs(lat) + 4 * Math.sin((lon + day * 5) / 30);
    return (field === 'tmax' ? base : base - 9) + bias;
  }
  const flow =
    -9 * Math.cos((lat * Math.PI) / 30) * (lat > 25 || lat < -25 ? -1 : 1);
  if (field === 'wind-u') return flow + 4 * Math.sin((lon + shift) / 20 + day);
  return (
    5 * Math.cos((lon + shift) / 17 + day) * Math.cos((lat * Math.PI) / 180)
  );
}

/** The run's range, so every day of a run shares one scale and offset. */
function range(model: Model, field: Field): { low: number; high: number } {
  let low = Number.POSITIVE_INFINITY;
  let high = Number.NEGATIVE_INFINITY;
  for (let day = 0; day < DAYS.length; day += 1) {
    for (let row = 0; row < HEIGHT; row += 4) {
      for (let col = 0; col < WIDTH; col += 4) {
        const v = value(model, field, day, lonOf(col), latOf(row));
        low = Math.min(low, v);
        high = Math.max(high, v);
      }
    }
  }
  return { low, high };
}

/** `index.json` for one model and field, as the builder writes it. */
export function indexOf(model: Model, field: Field): Record<string, unknown> {
  const { low, high } = range(model, field);
  const unit =
    field === 'rain' ? 'mm' : field.startsWith('wind') ? 'm/s' : '°C';
  return {
    model,
    field,
    run: model === 'gfs' ? '2026-12-04T18Z' : '2026-12-04T12Z',
    days: DAYS,
    width: WIDTH,
    height: HEIGHT,
    lon_min: -180,
    lat_max: 90,
    step: 1,
    scale: (high - low) / 254,
    offset: low,
    unit,
    built_at: '2026-12-04T20:00:00Z',
  };
}

/** One day's bytes. */
export function gridOf(model: Model, field: Field, day: string): Uint8Array {
  const dayIndex = DAYS.indexOf(day as (typeof DAYS)[number]);
  if (dayIndex < 0) return new Uint8Array(0);
  const index = indexOf(model, field) as { scale: number; offset: number };
  const bytes = new Uint8Array(WIDTH * HEIGHT);
  for (let row = 0; row < HEIGHT; row += 1) {
    for (let col = 0; col < WIDTH; col += 1) {
      const v = value(model, field, dayIndex, lonOf(col), latOf(row));
      const step =
        index.scale > 0 ? Math.round((v - index.offset) / index.scale) : 0;
      bytes[row * WIDTH + col] = Number.isFinite(step)
        ? Math.min(Math.max(step, 0), 254)
        : NO_DATA;
    }
  }
  return bytes;
}
