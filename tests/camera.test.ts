import { describe, expect, it } from 'vite-plus/test';
import {
  immersiveCountryZoom,
  openingCamera,
  shouldRotate,
} from '../src/utils/camera';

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

describe('where a country is looked at', () => {
  it('keeps the curve of the Earth and the sky in view, wider panes a little closer', () => {
    // A globe's disc is about 512 * 2^z / PI px across: at 1.9 a phone (393 px)
    // sees most of a disc 612 px wide with sky above and below it; at 2.6 a
    // 1440 px desktop sees a 989 px disc with sky at both sides.
    expect(immersiveCountryZoom(393)).toBe(1.9);
    expect(immersiveCountryZoom(1440)).toBe(2.6);
    expect(immersiveCountryZoom(699)).toBe(1.9);
    expect(immersiveCountryZoom(700)).toBe(2.6);
  });
});
