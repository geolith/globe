import { mount } from '@vue/test-utils';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vite-plus/test';
import GlobeReadout from '../src/components/GlobeReadout.vue';
import { useGlobeExperience } from '../src/composables/use-globe-experience';
import type { GlobeDataSource, GlobeLayer } from '../src/types';
import { formatHighLow } from '../src/utils/high-low';

// Owner, 10 Dec 2026: one Temperature layer. The map colours the day's
// maximum; every readout shows the maximum and the minimum, "31° / 19°".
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
  lowField: 'tmin',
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

function globeOn(start: string) {
  const asked: string[] = [];
  const globe = useGlobeExperience({
    layers: [RAIN, TEMP],
    source: SOURCE,
    start: { layerId: start },
    fetchJson: async (url) => {
      asked.push(url);
      const field = url.split('/')[2] ?? 'rain';
      return index(field, field === 'rain' ? 'mm' : 'degC');
    },
    // Rain cells hold 10 (mm), the maximum 31, the minimum 19 (°C).
    fetchBytes: (url) => {
      asked.push(url);
      const v = url.includes('/tmax/') ? 31 : url.includes('/tmin/') ? 19 : 10;
      return Promise.resolve(new Uint8Array(4).fill(v));
    },
    reducedMotion: true,
  });
  return { globe, asked };
}

describe('the High / Low reading', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('reads the minimum of the same day and model beside the maximum', async () => {
    const { globe } = globeOn('forecast-tmax');
    await vi.advanceTimersByTimeAsync(20);
    const r = globe.reading(0, 0);
    expect(r?.value).toBe(31);
    expect(r?.low).toBe(19);
  });

  it('fetches the minimum only while Temperature is on', async () => {
    const { globe, asked } = globeOn('forecast-rain');
    await vi.advanceTimersByTimeAsync(20);
    expect(asked.some((u) => u.includes('/tmin/'))).toBe(false);
    expect(globe.reading(0, 0)?.low ?? null).toBeNull();
    globe.selectLayer('forecast-tmax');
    await vi.advanceTimersByTimeAsync(20);
    expect(asked.some((u) => u.includes('/gfs/tmin/'))).toBe(true);
  });
});

describe('formatHighLow', () => {
  it('prints the maximum, then the minimum, whole degrees', () => {
    expect(formatHighLow(31.2, 18.6)).toBe('31° / 19°');
    expect(formatHighLow(-2.4, -9.5)).toBe('−2° / −10°');
    expect(formatHighLow(12, null)).toBe('12° / –');
  });
});

describe('GlobeReadout with a minimum', () => {
  it('prints "31° / 19°" with its High / Low label', () => {
    const wrapper = mount(GlobeReadout, {
      props: { value: 31, low: 19, unit: '°C' },
    });
    expect(wrapper.find('.globe-readout-value').text()).toBe('31° / 19°');
    expect(wrapper.text()).toContain('High / Low');
  });

  it('prints one value when the layer has no minimum', () => {
    const wrapper = mount(GlobeReadout, { props: { value: 12, unit: 'mm' } });
    expect(wrapper.find('.globe-readout-value').text()).toBe('12 mm');
  });
});
