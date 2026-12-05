import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vite-plus/test';
import GlobeCanvas from '../src/components/GlobeCanvas.vue';
import type { GlobeDataSource, GlobeLayer } from '../src/types';

const LAYERS: readonly GlobeLayer[] = [
  {
    id: 'forecast-rain',
    label: 'Rain forecast',
    kind: 'field',
    models: ['ecmwf-ifs'],
    fields: ['rain'],
  },
];

const SOURCE: GlobeDataSource = {
  indexUrl: (model, field) => `/data/fields/${model}/${field}/index.json`,
  gridUrl: (model, field, run, day) =>
    `/data/fields/${model}/${field}/${run}/${day}`,
};

const PROPS = {
  layers: LAYERS,
  dataSource: SOURCE,
  style: { version: 8 as const, sources: {}, layers: [] },
};

describe('GlobeCanvas', () => {
  it('draws the skeleton, not a black box, while the map is loading', () => {
    const wrapper = mount(GlobeCanvas, {
      props: { ...PROPS, status: 'loading' as const },
    });
    expect(wrapper.find('[data-globe-skeleton]').exists()).toBe(true);
    expect(wrapper.find('canvas').exists()).toBe(false);
    expect(wrapper.attributes('data-globe')).toBe('loading');
  });

  it("exposes the caller's status on the element the sweep asserts on", () => {
    const wrapper = mount(GlobeCanvas, {
      props: { ...PROPS, status: 'ready' as const },
    });
    expect(wrapper.attributes('data-globe')).toBe('ready');
  });

  it('a 0×0 container mounts no map and logs no error', () => {
    const spy = vi.spyOn(console, 'error');
    mount(GlobeCanvas, { props: { ...PROPS, status: 'ready' as const } });
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});
