import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vite-plus/test';
import { useGlobeExperience } from '../src/composables/use-globe-experience';
import { STEP_MS } from '../src/composables/use-globe-playback';
import type { GlobeDataSource, GlobeLayer } from '../src/types';

/**
 * The play loop eases each day into the next, then swaps the pair of frames.
 * A jump would be a swap where the value under a point is not the value just
 * left. The days below hold 10, 20 and 40 mm in every cell, so the expected
 * numbers are arithmetic: halfway between day 1 and day 2 is 15, and so on.
 */
const LAYER: GlobeLayer = {
  id: 'forecast-rain',
  label: 'Rain forecast',
  kind: 'field',
  models: ['gfs'],
  fields: ['rain'],
};
const DAYS = ['2026-12-05', '2026-12-06', '2026-12-07'];
const MM: Readonly<Record<string, number>> = {
  '2026-12-05': 10,
  '2026-12-06': 20,
  '2026-12-07': 40,
};
const SOURCE: GlobeDataSource = {
  indexUrl: (model, field) => `/${model}/${field}/index.json`,
  gridUrl: (model, field, run, day) => `/${model}/${field}/${run}/${day}`,
};

const index = {
  model: 'gfs',
  field: 'rain',
  run: '2026-12-05T00Z',
  days: DAYS,
  width: 2,
  height: 2,
  lon_min: -0.25,
  lat_max: 0.25,
  step: 0.5,
  // One byte of 1 = 1 mm: a day of 20 mm is the byte 20.
  scale: 1,
  offset: 0,
  unit: 'mm',
  built_at: '2026-12-05T01:00:00Z',
};

describe('the play loop', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    let id = 0;
    vi.stubGlobal(
      'requestAnimationFrame',
      (callback: (now: number) => void) => {
        id += 1;
        setTimeout(() => callback(performance.now()), 16);
        return id;
      },
    );
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('shows the value it just left, to the millimetre, after every swap', async () => {
    const globe = useGlobeExperience({
      layers: [LAYER],
      source: SOURCE,
      fetchJson: () => Promise.resolve(index),
      fetchBytes: (url) => {
        const day = url.split('/').pop() ?? '';
        return Promise.resolve(new Uint8Array(4).fill(MM[day] ?? 0));
      },
      reducedMotion: false,
    });
    await vi.advanceTimersByTimeAsync(50);
    expect(globe.status.value).toBe('ready');
    expect(globe.reading(0, 0)?.value).toBeCloseTo(10, 6);

    globe.playback.toggle(true);
    // Halfway through the first step: 15 mm.
    await vi.advanceTimersByTimeAsync(STEP_MS / 2);
    const half = globe.reading(0, 0)?.value ?? NaN;
    expect(half).toBeGreaterThan(14);
    expect(half).toBeLessThan(16);

    // Walk through the swap in frame-sized steps: no two neighbouring samples
    // differ by more than the slope of the blend allows (10 mm in a step of
    // STEP_MS is 0.09 mm per 16 ms; the larger step of 20 mm is 0.18 mm).
    let previous = half;
    for (let tick = 0; tick < (STEP_MS * 1.2) / 16; tick += 1) {
      await vi.advanceTimersByTimeAsync(16);
      const now = globe.reading(0, 0)?.value ?? NaN;
      expect(Math.abs(now - previous), `tick ${tick}`).toBeLessThan(1);
      previous = now;
    }
    globe.playback.stop();
  });
});
