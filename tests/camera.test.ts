import { describe, expect, it } from 'vite-plus/test';
import { openingCamera, shouldRotate } from '../src/utils/camera';

describe('opening camera', () => {
  it("opens on the visitor's country, close enough to fill the pane", () => {
    expect(openingCamera([78.9, 22.6])).toEqual({
      center: [78.9, 22.6],
      zoom: 3.3,
      pitch: 0,
    });
  });

  it('opens on the world when the country is unknown', () => {
    expect(openingCamera(null).center).toEqual([0, 20]);
    expect(openingCamera(null).zoom).toBe(1.8);
  });

  it('never rotates for a reduced-motion visitor, or after an interaction', () => {
    expect(shouldRotate(false, false)).toBe(true);
    expect(shouldRotate(true, false)).toBe(false);
    expect(shouldRotate(false, true)).toBe(false);
  });
});
