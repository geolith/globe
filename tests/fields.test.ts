import { ref } from 'vue';
import { describe, expect, it } from 'vite-plus/test';
import { useGlobeFields } from '../src/composables/use-globe-fields';
import type { FieldIndexDto, GlobeDataSource } from '../src/types';

const INDEX: FieldIndexDto = {
  model: 'gfs',
  field: 'rain',
  run: '2026-12-05T00Z',
  days: ['2026-12-05', '2026-12-06'],
  width: 2,
  height: 2,
  lon_min: -1,
  lat_max: 1,
  step: 0.25,
  // value = offset + byte * scale; the bytes below are 0..3, so the cells are
  // 10, 10.5, 11 and 11.5 mm — arithmetic from outside the decoder.
  scale: 0.5,
  offset: 10,
  unit: 'mm',
  built_at: '2026-12-05T00:05:00Z',
};

const B_GZ = new Uint8Array([0, 1, 2, 3]);

const SOURCE: GlobeDataSource = {
  indexUrl: (model, field) => `/data/fields/${model}/${field}/index.json`,
  gridUrl: (model, field, run, day) =>
    `/data/fields/${model}/${field}/${run}/${day}`,
};

const selection = (dayIndex = 0) =>
  ref({ layerId: 'forecast-rain', model: 'gfs' as const, dayIndex });

describe('useGlobeFields', () => {
  it('loads the index, then the chosen day and the next for the blend', async () => {
    const urls: string[] = [];
    const fields = useGlobeFields({
      source: SOURCE,
      selection: selection(),
      fetchJson: async (url) => {
        urls.push(url);
        return INDEX;
      },
      fetchBytes: async (url) => {
        urls.push(url);
        return B_GZ;
      },
    });
    await fields.load();
    expect(urls).toEqual([
      '/data/fields/gfs/rain/index.json',
      '/data/fields/gfs/rain/2026-12-05T00Z/2026-12-05',
      '/data/fields/gfs/rain/2026-12-05T00Z/2026-12-06',
    ]);
    expect(fields.status.value).toBe('ready');
    expect(fields.frames.value.length).toBe(2);
    expect(fields.frames.value[0]?.valueAt(-0.6, 0.6)).toBe(11.5);
    expect(fields.labels.value).toEqual(INDEX.days);
  });

  it('a run with one day left blends from that day to itself, not to a 404', async () => {
    const urls: string[] = [];
    const fields = useGlobeFields({
      source: SOURCE,
      selection: selection(0),
      fetchJson: async () => ({ ...INDEX, days: ['2026-12-05'] }),
      fetchBytes: async (url) => {
        urls.push(url);
        return B_GZ;
      },
    });
    await fields.load();
    expect(urls).toHaveLength(1);
    expect(fields.frames.value.length).toBe(2);
    expect(fields.frames.value[1]?.meta.day).toBe('2026-12-05');
    expect(fields.mix.value).toBe(0);
  });

  it('a country or run with no data is "empty", never a zero field', async () => {
    const fields = useGlobeFields({
      source: SOURCE,
      selection: selection(),
      fetchJson: async () => {
        throw Object.assign(new Error('no index'), { status: 404 });
      },
      fetchBytes: async () => B_GZ,
    });
    await fields.load();
    expect(fields.status.value).toBe('empty');
    expect(fields.frames.value).toEqual([]);
  });

  it('a failed grid after a good index is "error", and keeps the old frames', async () => {
    let fail = false;
    const fields = useGlobeFields({
      source: SOURCE,
      selection: selection(),
      fetchJson: async () => INDEX,
      fetchBytes: async () => {
        if (fail) throw new Error('network down');
        return B_GZ;
      },
    });
    await fields.load();
    const good = fields.frames.value;
    fail = true;
    await fields.load();
    expect(fields.status.value).toBe('error');
    expect(fields.frames.value).toBe(good);
  });
});
