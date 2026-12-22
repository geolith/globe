import { describe, expect, it } from 'vite-plus/test';
import { isOnEarth, readoutPlace } from '../src/utils/readout-place';

// Owner, 22 Dec 2026: the value under the pointer is "a small chip beside the
// pointer", never a bar. The numbers below are worked by hand for a 1000 x 600
// map: the chip needs 14 px + 224 px to its right and 14 px + 48 px below.
const BOX = { width: 1000, height: 600 };

describe('readoutPlace', () => {
  it('opens below and to the right of a pointer in the middle', () => {
    expect(readoutPlace({ x: 500, y: 300 }, BOX)).toEqual({
      left: 500,
      top: 300,
      flipX: false,
      flipY: false,
    });
  });

  it('opens on the left when fewer than 238 px are left to the right', () => {
    // 1000 - 763 = 237 < 238
    expect(readoutPlace({ x: 763, y: 100 }, BOX).flipX).toBe(true);
    // 1000 - 762 = 238: it still fits
    expect(readoutPlace({ x: 762, y: 100 }, BOX).flipX).toBe(false);
  });

  it('opens above when fewer than 62 px are left below', () => {
    // 600 - 539 = 61 < 62
    expect(readoutPlace({ x: 100, y: 539 }, BOX).flipY).toBe(true);
    // 600 - 538 = 62: it still fits
    expect(readoutPlace({ x: 100, y: 538 }, BOX).flipY).toBe(false);
  });

  it('flips both ways in the bottom right corner', () => {
    const place = readoutPlace({ x: 990, y: 590 }, BOX);
    expect(place.flipX).toBe(true);
    expect(place.flipY).toBe(true);
  });

  it('never flips a pointer at the top left', () => {
    const place = readoutPlace({ x: 0, y: 0 }, BOX);
    expect(place.flipX).toBe(false);
    expect(place.flipY).toBe(false);
  });
});

describe('isOnEarth', () => {
  it('accepts a point the round trip returns to', () => {
    expect(isOnEarth({ x: 400, y: 300 }, { x: 400.4, y: 299.6 })).toBe(true);
  });

  it('refuses a point whose rim answer lies far from the pointer', () => {
    // A pointer 90 px outside the sphere: the rim's place is 90 px away.
    expect(isOnEarth({ x: 400, y: 300 }, { x: 400, y: 390 })).toBe(false);
  });

  it('takes 2 px as the edge of the tolerance', () => {
    expect(isOnEarth({ x: 0, y: 0 }, { x: 2, y: 0 })).toBe(true);
    expect(isOnEarth({ x: 0, y: 0 }, { x: 2.1, y: 0 })).toBe(false);
  });
});
