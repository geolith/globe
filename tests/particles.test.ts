import { ref } from 'vue';
import { describe, expect, it } from 'vite-plus/test';
import { useGlobeParticles } from '../src/composables/use-globe-particles';
import type { FieldIndexDto, GlobeDataSource } from '../src/types';

const index = (field: 'wind-u' | 'wind-v'): FieldIndexDto => ({
  model: 'gfs',
  field,
  run: '2026-12-05T00Z',
  days: ['2026-12-05'],
  width: 2,
  height: 1,
  lon_min: -1,
  lat_max: 1,
  step: 0.25,
  scale: 0.5,
  offset: -5,
  unit: 'm/s',
  built_at: '2026-12-05T00:05:00Z',
});

const SOURCE: GlobeDataSource = {
  indexUrl: (model, field) => `/data/fields/${model}/${field}/index.json`,
  gridUrl: (model, field, run, day) =>
    `/data/fields/${model}/${field}/${run}/${day}`,
};

const selection = ref({
  layerId: 'wind',
  model: 'gfs' as const,
  dayIndex: 0,
});

describe('useGlobeParticles', () => {
  it('loads both components of the 10 m wind for the selected day', async () => {
    const urls: string[] = [];
    const particles = useGlobeParticles({
      source: SOURCE,
      selection,
      fetchJson: async (url) => {
        urls.push(url);
        return index(url.includes('wind-u') ? 'wind-u' : 'wind-v');
      },
      fetchBytes: async (url) =>
        url.includes('wind-u')
          ? new Uint8Array([2, 4])
          : new Uint8Array([6, 8]),
    });
    await particles.load();
    expect(urls.sort()).toEqual([
      '/data/fields/gfs/wind-u/index.json',
      '/data/fields/gfs/wind-v/index.json',
    ]);
    expect(particles.status.value).toBe('ready');
    // value = offset + byte * scale: -5 + 2 * 0.5 = -4 m/s eastward.
    expect(particles.wind.value?.u.valueAt(-0.9, 0.9)).toBe(-4);
    expect(particles.wind.value?.v.valueAt(-0.9, 0.9)).toBe(-2);
  });

  it('a run without wind is empty, and draws no particles', async () => {
    const particles = useGlobeParticles({
      source: SOURCE,
      selection,
      fetchJson: async () => {
        throw Object.assign(new Error('no wind'), { status: 404 });
      },
      fetchBytes: async () => new Uint8Array([0, 0]),
    });
    await particles.load();
    expect(particles.status.value).toBe('empty');
    expect(particles.wind.value).toBeNull();
  });
});
