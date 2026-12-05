import { describe, expect, it } from 'vite-plus/test';
import {
  DISTRICT_FADE,
  FIELD_FADE,
  PARTICLE_CAP,
  districtOpacity,
  fieldOpacity,
  particleCount,
} from '../src/utils/handover';

describe('field and district handover', () => {
  it('hands the globe from the field to the districts between 6.5 and 8', () => {
    expect(fieldOpacity(6)).toBe(1);
    expect(fieldOpacity(8.5)).toBe(0);
    expect(districtOpacity(6)).toBe(0);
    expect(districtOpacity(8.5)).toBe(1);
    expect(fieldOpacity(7.25)).toBeCloseTo(0.5, 6);
  });

  it('never leaves a gap between the two ramps', () => {
    expect(FIELD_FADE).toEqual(DISTRICT_FADE);
  });

  it('runs 42k particles on a desktop, fewer on a phone', () => {
    expect(particleCount(1440, 1, false)).toBe(42_000);
    expect(particleCount(393, 3, false)).toBeLessThan(20_000);
    expect(particleCount(1440, 1, true)).toBe(0);
    expect(particleCount(1440, 1, false)).toBe(PARTICLE_CAP);
  });
});
