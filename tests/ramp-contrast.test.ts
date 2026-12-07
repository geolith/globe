import { describe, expect, it } from 'vite-plus/test';
import { valuePalette } from '../src/utils/ramps';

// Light rain must read as rain, not as sea: the ramp at 1, 5 and 10 mm/day,
// drawn over a data map's water, differs from the water by ΔE ≥ 20 (CIE76).
// The waters: the public /data light theme's quiet grey and the dark theme's.
const WATERS = { light: '#d6dadd', dark: '#31353f' } as const;

const hex = (h: string): number[] =>
  [1, 3, 5, 7].map((i) => parseInt(h.slice(i, i + 2) || 'ff', 16));
const lin = (c: number): number => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
const lab = (rgb: number[]): number[] => {
  const [R, G, B] = rgb.map(lin) as [number, number, number];
  const f = (t: number): number =>
    t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116;
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047);
  const y = f(0.2126 * R + 0.7152 * G + 0.0722 * B);
  const z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
};
const deltaE = (a: number[], b: number[]): number => {
  const [la, lb] = [lab(a), lab(b)];
  return Math.hypot(...la.map((v, i) => v - (lb[i] ?? 0)));
};

describe('rain against the sea', () => {
  const palette = valuePalette({ field: 'rain', scale: 1, offset: 0 });
  for (const [scheme, water] of Object.entries(WATERS))
    for (const mm of [1, 5, 10])
      it(`${mm} mm/day differs from the ${scheme} water by ΔE ≥ 20`, () => {
        const [r, g, b, a] = hex(palette[mm] ?? '#00000000') as [
          number,
          number,
          number,
          number,
        ];
        const w = hex(water).slice(0, 3);
        const alpha = a / 255;
        const drawn = [r, g, b].map(
          (c, i) => c * alpha + (w[i] ?? 0) * (1 - alpha),
        );
        expect(deltaE(drawn, w)).toBeGreaterThanOrEqual(20);
      });
});
