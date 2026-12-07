import { describe, expect, it } from 'vite-plus/test';
import * as camera from '../src/utils/camera';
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
    // A globe's disc is about 512 * 2^z / PI px across: at 1.2 a phone (393 px)
    // sees the whole 375 px disc with sky all round it; at 2.6 a
    // 1440 px desktop sees a 989 px disc with sky at both sides.
    expect(immersiveCountryZoom(393)).toBe(1.2);
    expect(immersiveCountryZoom(1440)).toBe(2.6);
    expect(immersiveCountryZoom(699)).toBe(1.2);
    expect(immersiveCountryZoom(700)).toBe(2.6);
  });
});

describe('the immersive opening', () => {
  it("opens on the visitor's country as a globe: centred on it, curve and sky in view", () => {
    const { immersiveOpening } = camera;
    expect(immersiveOpening([78.9, 22.6], 393)).toEqual({
      center: [78.9, 22.6],
      zoom: 1.2,
      pitch: 0,
    });
    expect(immersiveOpening([78.9, 22.6], 1440).zoom).toBe(2.6);
  });

  it('keeps a far-north or far-south country off the pole, and opens on the world without one', () => {
    const { immersiveOpening } = camera;
    expect(immersiveOpening([-42, 72], 393).center).toEqual([-42, 45]);
    expect(immersiveOpening([170, -45], 393).center).toEqual([170, -35]);
    expect(immersiveOpening(null, 1440).center).toEqual([0, 20]);
  });
});

describe('a tap on the far globe', () => {
  it('flies in to the tapped place when no district is under the finger and the globe is far out', () => {
    expect(camera.tapZoom(1.2, false)).toBe(3.4);
    expect(camera.tapZoom(2.9, false)).toBe(3.4);
  });

  it('does nothing when a district is hit or the globe is already close', () => {
    expect(camera.tapZoom(1.2, true)).toBeNull();
    expect(camera.tapZoom(3, false)).toBeNull();
    expect(camera.tapZoom(6, false)).toBeNull();
  });
});

describe('when the globe turns', () => {
  it('holds still on a known country, so the place under the finger is the country', () => {
    expect(camera.turnsOnOpen({ reducedMotion: false, country: true })).toBe(
      false,
    );
  });
  it('turns slowly over the world when no country is known, never under reduced motion', () => {
    expect(camera.turnsOnOpen({ reducedMotion: false, country: false })).toBe(
      true,
    );
    expect(camera.turnsOnOpen({ reducedMotion: true, country: false })).toBe(
      false,
    );
  });
});
