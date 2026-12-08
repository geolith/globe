import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vite-plus/test';
import { useGlobeExperience } from '../src/composables/use-globe-experience';
import type { GlobeDataSource, GlobeLayer } from '../src/types';

/**
 * A field switch (rain → temperature) never leaves the previous layer's data
 * drawn under the new layer's name. While the new frames load the old ones
 * may stay (no empty flash), but when the new layer fails to load, the old
 * layer's frames go: a reader must never read rain as temperature (the owner's
 * report, 9 Dec 2026: "the map did not change").
 */
const RAIN: GlobeLayer = {
  id: 'forecast-rain',
  label: 'Rain forecast',
  kind: 'field',
  models: ['gfs'],
  fields: ['rain'],
};
const TEMP: GlobeLayer = {
  id: 'forecast-tmax',
  label: 'Temperature forecast',
  kind: 'field',
  models: ['gfs'],
  fields: ['tmax'],
};
const SOURCE: GlobeDataSource = {
  indexUrl: (model, field) => `/${model}/${field}/index.json`,
  gridUrl: (model, field, run, day) => `/${model}/${field}/${run}/${day}`,
};
const index = (field: string, unit: string) => ({
  model: 'gfs',
  field,
  run: '2026-12-05T00Z',
  days: ['2026-12-05', '2026-12-06'],
  width: 2,
  height: 2,
  lon_min: -0.25,
  lat_max: 0.25,
  step: 0.5,
  scale: 1,
  offset: 0,
  unit,
  built_at: '2026-12-05T01:00:00Z',
});

function globeWith(tmax: 'ok' | 'fails' | 'slow') {
  let release: () => void = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const globe = useGlobeExperience({
    layers: [RAIN, TEMP],
    source: SOURCE,
    fetchJson: async (url) => {
      if (url.includes('/tmax/')) {
        if (tmax === 'fails')
          throw Object.assign(new Error('upstream'), { status: 503 });
        if (tmax === 'slow') await gate;
        return index('tmax', 'degC');
      }
      return index('rain', 'mm');
    },
    // Rain cells hold 10 (mm); temperature cells hold 30 (°C).
    fetchBytes: (url) =>
      Promise.resolve(new Uint8Array(4).fill(url.includes('/tmax/') ? 30 : 10)),
    reducedMotion: true,
  });
  return { globe, release };
}

describe('a field switch', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('draws the new layer once it is loaded', async () => {
    const { globe } = globeWith('ok');
    await vi.advanceTimersByTimeAsync(20);
    expect(globe.reading(0, 0)?.value).toBe(10);
    globe.selectLayer('forecast-tmax');
    await vi.advanceTimersByTimeAsync(20);
    expect(globe.status.value).toBe('ready');
    expect(globe.reading(0, 0)?.value).toBe(30);
    expect(globe.legend.value?.unit).not.toBe('mm');
  });

  it('says it is loading while the old frames stay', async () => {
    const { globe, release } = globeWith('slow');
    await vi.advanceTimersByTimeAsync(20);
    globe.selectLayer('forecast-tmax');
    await vi.advanceTimersByTimeAsync(20);
    expect(globe.status.value).toBe('loading');
    release();
    await vi.advanceTimersByTimeAsync(20);
    expect(globe.reading(0, 0)?.value).toBe(30);
  });

  it('never keeps rain on screen as temperature when temperature fails', async () => {
    const { globe } = globeWith('fails');
    await vi.advanceTimersByTimeAsync(20);
    expect(globe.reading(0, 0)?.value).toBe(10);
    globe.selectLayer('forecast-tmax');
    await vi.advanceTimersByTimeAsync(20);
    expect(globe.status.value).toBe('error');
    expect(globe.frames.value).toHaveLength(0);
    expect(globe.reading(0, 0)).toBeNull();
  });
});
