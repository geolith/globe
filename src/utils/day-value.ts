/** The most characters a day's value takes in the strip (the minus sign counts). */
export const DAY_VALUE_CHARS = 4;

/**
 * A day's value as the strip draws it under its bar: at most four characters,
 * the same few shapes for every field (rain, temperature, wind), so a column
 * is as wide as four digits and a long number can never run over its
 * neighbour (owner, 22 Dec 2026: "2.4555" over the next day's value).
 *
 *   under 10      one decimal      2.5   0.3  -5.4
 *   10 to 999     whole number     55    120  -12
 *   1000 to 9999  whole number     1000  9999
 *   above         thousands, millions   12k  1M
 *
 * A value that rounds to nothing is `0` (never `-0`, never `0.0`, which reads
 * as a measurement of a tenth); no reading is a dash.
 */
export function dayValueText(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '–';
  const tenth = Math.round(value * 10) / 10;
  if (tenth === 0) return '0';
  if (Math.abs(tenth) < 10) return tenth.toFixed(1);
  const whole = Math.round(value);
  if (fits(String(whole))) return String(whole);
  const thousands = Math.round(value / 1_000);
  if (fits(`${thousands}k`)) return `${thousands}k`;
  const millions = Math.round(value / 1_000_000);
  if (millions !== 0 && fits(`${millions}M`)) return `${millions}M`;
  // A value no field of this strip reaches (below -99k, past 999M): say so,
  // never overflow and never print a rounded-away `0M`.
  return value < 0 ? '-big' : 'big';
}

const fits = (text: string): boolean => text.length <= DAY_VALUE_CHARS;
