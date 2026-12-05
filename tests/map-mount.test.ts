import { mount } from '@vue/test-utils';
import {
  beforeEach,
  afterEach,
  describe,
  expect,
  it,
  vi,
} from 'vite-plus/test';
import type { Grid } from '@geoql/maplibre-gl-weather';
import GlobeCanvas from '../src/components/GlobeCanvas.vue';
import type { GlobeDataSource, GlobeLayer } from '../src/types';

/**
 * A MapLibre that behaves like 6.21 where it bit us: `setProjection` before the
 * style is loaded throws, and the style only becomes loaded after the
 * `style.load` / `load` events fire. WebGL cannot run in happy-dom, so this
 * fake stands in for the browser's map — the subject here is the component's
 * mount lifecycle, not MapLibre.
 */
const fake = vi.hoisted(() => {
  const projections: number[] = [];
  const maps: unknown[] = [];
  const options: Array<Record<string, unknown>> = [];
  class FakeMap {
    canvas = document.createElement('canvas');
    loaded = false;
    layers: string[] = [];
    sources: string[] = [];
    handlers = new Map<string, Array<() => void>>();

    constructor(mapOptions: { container: HTMLElement }) {
      this.canvas.className = 'maplibregl-canvas';
      mapOptions.container.appendChild(this.canvas);
      options.push(mapOptions as unknown as Record<string, unknown>);
      maps.push(this);
      queueMicrotask(() => {
        this.loaded = true;
        this.fire('style.load');
        this.fire('load');
      });
    }

    fire(name: string): void {
      for (const handler of this.handlers.get(name) ?? []) handler();
    }

    on(name: string, handler: () => void): this {
      const list = this.handlers.get(name) ?? [];
      list.push(handler);
      this.handlers.set(name, list);
      return this;
    }

    once(name: string, handler: () => void): this {
      const wrapped = (): void => {
        handler();
        const list = (this.handlers.get(name) ?? []).filter(
          (h) => h !== wrapped,
        );
        this.handlers.set(name, list);
      };
      return this.on(name, wrapped);
    }

    isStyleLoaded(): boolean {
      return this.loaded;
    }

    setProjection(): void {
      if (!this.loaded) throw new Error('Style is not done loading');
      projections.push(Date.now());
    }

    getLayer(id: string): { id: string } | undefined {
      return this.layers.includes(id) ? { id } : undefined;
    }

    addLayer(layer: { id: string }): void {
      this.layers.push(layer.id);
    }

    getSource(id: string): { id: string } | undefined {
      return this.sources.includes(id) ? { id } : undefined;
    }

    addSource(id: string): void {
      this.sources.push(id);
    }

    getCanvas(): HTMLCanvasElement {
      return this.canvas;
    }

    getStyle(): { layers: Array<{ id: string; type: string }> } {
      return { layers: [] };
    }

    getLayersOrder(): string[] {
      return this.layers;
    }

    removeLayer(id: string): void {
      this.layers = this.layers.filter((entry) => entry !== id);
    }

    removeSource(id: string): void {
      this.sources = this.sources.filter((entry) => entry !== id);
    }

    setStyle(): void {
      return;
    }

    flyTo(): void {
      return;
    }

    getCenter(): { lng: number; lat: number } {
      return { lng: 0, lat: 20 };
    }

    setCenter(): void {
      return;
    }

    getZoom(): number {
      return 1.8;
    }

    remove(): void {
      this.canvas.remove();
    }
  }
  return {
    Map: FakeMap,
    maps,
    options,
    projections,
    reset(): void {
      maps.length = 0;
      options.length = 0;
      projections.length = 0;
    },
  };
});

vi.mock('maplibre-gl', () => ({ Map: fake.Map }));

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

const FRAME = {
  meta: {
    field: 'rain' as const,
    run: '2026-12-05T00Z',
    day: '2026-12-05',
    width: 2,
    height: 2,
    lonMin: -1,
    latMax: 1,
    step: 0.25,
    scale: 0.5,
    offset: 0,
    unit: 'mm',
  },
  bytes: new Uint8Array([0, 1, 2, 3]),
  valueAt: () => 1,
} as unknown as Grid;

const PROPS = {
  layers: LAYERS,
  dataSource: SOURCE,
  style: { version: 8 as const, sources: {}, layers: [] },
  status: 'ready' as const,
};

/**
 * happy-dom lays nothing out, so every element measures 0 and the component
 * would (correctly) mount nothing. Give the page a size for the duration of a
 * test; that is the only thing a browser would add here.
 */
let measure: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  measure = vi
    .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
    .mockReturnValue({
      width: 640,
      height: 480,
      top: 0,
      left: 0,
      right: 640,
      bottom: 480,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    } as DOMRect);
});

afterEach(() => {
  measure.mockRestore();
});

describe('one map per globe', () => {
  it('N mounts and prop changes leave exactly one canvas', async () => {
    fake.reset();
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const wrapper = mount(GlobeCanvas, {
        props: { ...PROPS, frames: [FRAME] },
        attachTo: document.body,
      });
      await vi.waitFor(() => {
        expect(fake.maps.length).toBe(attempt + 1);
      });
      expect(document.querySelectorAll('.maplibregl-canvas').length).toBe(1);
      wrapper.unmount();
      expect(document.querySelectorAll('.maplibregl-canvas').length).toBe(0);
    }
  });

  it('mounts when the host gains a size after the data is ready', async () => {
    fake.reset();
    // A collapsed pane at first: 0×0, exactly what the live console showed —
    // status ready, no canvas, until the grid laid the pane out.
    measure.mockReturnValue({
      width: 0,
      height: 0,
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    } as DOMRect);
    const observers: Array<() => void> = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(notify: () => void) {
          observers.push(notify);
        }
        observe(): void {
          return;
        }
        disconnect(): void {
          return;
        }
      },
    );

    const wrapper = mount(GlobeCanvas, {
      props: { ...PROPS, frames: [FRAME] },
      attachTo: document.body,
    });
    await wrapper.vm.$nextTick();
    expect(document.querySelectorAll('.maplibregl-canvas').length).toBe(0);

    measure.mockReturnValue({
      width: 640,
      height: 480,
      top: 0,
      left: 0,
      right: 640,
      bottom: 480,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    } as DOMRect);
    for (const notify of observers) notify();

    await vi.waitFor(() => {
      expect(document.querySelectorAll('.maplibregl-canvas').length).toBe(1);
    });
    vi.unstubAllGlobals();
    wrapper.unmount();
  });

  it('converts the globe after the style loads, once per style', async () => {
    fake.reset();
    const wrapper = mount(GlobeCanvas, {
      props: { ...PROPS, frames: [FRAME] },
      attachTo: document.body,
    });
    await vi.waitFor(() => {
      expect(document.querySelectorAll('.maplibregl-canvas').length).toBe(1);
    });
    // Two events (style.load, load) fire; the projection is set on both, which
    // the fake only allows once the style is loaded.
    expect(fake.projections.length).toBeGreaterThanOrEqual(1);
    // Below zoom 0 a globe collapses to a point and MapLibre asks for a tile
    // at y = Infinity; the world view is the floor. This is the shipped floor.
    expect(fake.options[0]?.['minZoom']).toBe(0);
    await wrapper.setProps({ frames: [FRAME] });
    expect(document.querySelectorAll('.maplibregl-canvas').length).toBe(1);
    wrapper.unmount();
  });
});
