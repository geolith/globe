const MINUS = '−';

/**
 * A day's maximum and minimum temperature, maximum first, whole degrees:
 * `31° / 19°`. Halves round away from zero, below zero as above it (−9.5 is
 * −10); a missing value is a dash, never a number.
 */
export function formatHighLow(high: number | null, low: number | null): string {
  const one = (v: number | null): string =>
    v === null
      ? '–'
      : `${Math.sign(v) * Math.round(Math.abs(v))}°`.replace('-', MINUS);
  return `${one(high)} / ${one(low)}`;
}
