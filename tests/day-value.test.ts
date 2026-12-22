import { describe, expect, it } from 'vite-plus/test';
import { DAY_VALUE_CHARS, dayValueText } from '../src/utils/day-value';

// Owner, 22 Dec 2026: wide numbers ran over the next day ("2.4555…"). Every
// expectation below is written by hand from the rule (one decimal under 10,
// whole numbers from 10, k and M past four characters), not read from the code.
describe('dayValueText', () => {
  it.each([
    [0, '0'],
    [0.0, '0'],
    [0.04, '0'],
    [-0.04, '0'],
    [0.05, '0.1'],
    [2.4555, '2.5'],
    [2.44, '2.4'],
    [5.3, '5.3'],
    [9.94, '9.9'],
    [-5.4, '-5.4'],
  ])('writes %s under 10 with one decimal: %s', (value, text) => {
    expect(dayValueText(value)).toBe(text);
  });

  it.each([
    [9.96, '10'],
    [10, '10'],
    [10.4, '10'],
    [55.3, '55'],
    [55.5, '56'],
    [99.9, '100'],
    [120.75, '121'],
    [999.4, '999'],
    [1000, '1000'],
    [9999.4, '9999'],
    [-12.3, '-12'],
    [-99.6, '-100'],
    [-999, '-999'],
  ])('writes %s as a whole number: %s', (value, text) => {
    expect(dayValueText(value)).toBe(text);
  });

  it.each([
    [10_000, '10k'],
    [12_400, '12k'],
    [999_499, '999k'],
    [999_500, '1M'],
    [1_000_000, '1M'],
    [48_000_000, '48M'],
    [-10_000, '-10k'],
    [-1000.4, '-1k'],
    [-9999.6, '-10k'],
    [-123_456, '-big'],
    [2_000_000_000, 'big'],
  ])('writes %s in thousands or millions: %s', (value, text) => {
    expect(dayValueText(value)).toBe(text);
  });

  it('shows a dash for no reading', () => {
    expect(dayValueText(null)).toBe('–');
    expect(dayValueText(Number.NaN)).toBe('–');
    expect(dayValueText(Number.POSITIVE_INFINITY)).toBe('–');
  });

  it('never writes more than four characters, for rain, temperature or wind', () => {
    const samples = [
      0, 0.0, 2.4555, 55.3, 120.75, 1000, -0.01, -5.55, -40.2, 99.95, 999.5,
      9999.5, 12345.6, 999_999, 12_345_678, -123_456,
    ];
    for (const value of samples)
      expect(dayValueText(value).length).toBeLessThanOrEqual(DAY_VALUE_CHARS);
  });
});
