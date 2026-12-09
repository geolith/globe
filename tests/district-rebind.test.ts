import { mount } from '@vue/test-utils';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vite-plus/test';
import type { Grid } from '@geoql/maplibre-gl-weather';
import GlobeCanvas from '../src/components/GlobeCanvas.vue';
import type { GlobeDataSource, GlobeLayer } from '../src/types';

/**
 * A style change (a theme switch: `setStyle(diff: false)` → `style.load`)
 * wires the district layers again. Their click handlers must be bound once:
 * the old binding is undone first, so one click is one `select`, however many
 * times the style changed (audit GLOBE-2, 9 Dec 2026: the unbind was dropped,
 * and a click after N theme switches selected the district N + 1 times).
 */
const fake = vi.hoisted(() => {
  type Handler = (event?: unknown) => void;
  const maps: FakeMap[] = [];
  class FakeMap {
    canvas = document.createElement('canvas');
    loaded = false;
    layers: string[] = [];
    sources: string[] = [];
    handlers = new Map<string, Handler[]>();
    layerHandlers = new Map<string, Handler[]>();

    constructor(options: { container: HTMLElement }) {
      this.canvas.className = 'maplibregl-canvas';
      options.container.appendChild(this.canvas);
      maps.push(this);
      queueMicrotask(() => {
        this.loaded = true;
        this.fire('style.load');
        this.fire('load');
      });
    }
    fire(name: string, event?: unknown): void {
      for (const handler of [...(this.handlers.get(name) ?? [])])
        handler(event);
    }
    fireOn(name: string, layer: string, event: unknown): void {
      for (const handler of [
        ...(this.layerHandlers.get(`${name} ${layer}`) ?? []),
      ])
        handler(event);
    }
    on(name: string, a: string | Handler, b?: Handler): this {
      const [key, handler, store] =
        typeof a === 'string'
          ? [`${name} ${a}`, b!, this.layerHandlers]
          : [name, a, this.handlers];
      store.set(key, [...(store.get(key) ?? []), handler]);
      return this;
    }
    off(name: string, a: string | Handler, b?: Handler): this {
      const [key, handler, store] =
        typeof a === 'string'
          ? [`${name} ${a}`, b!, this.layerHandlers]
          : [name, a, this.handlers];
      store.set(
        key,
        (store.get(key) ?? []).filter((entry) => entry !== handler),
      );
      return this;
    }
    once(name: string, handler: Handler): this {
      const wrapped: Handler = (event) => {
        this.off(name, wrapped);
        handler(event);
      };
      return this.on(name, wrapped);
    }
    isStyleLoaded(): boolean {
      return this.loaded;
    }
    setProjection(): void {}
    setSky(): void {}
    getLayer(id: string) {
      return this.layers.includes(id) ? { id } : undefined;
    }
    addLayer(layer: { id: string }): void {
      this.layers.push(layer.id);
    }
    removeLayer(id: string): void {
      this.layers = this.layers.filter((entry) => entry !== id);
    }
    getSource(id: string) {
      return this.sources.includes(id) ? { id } : undefined;
    }
    addSource(id: string): void {
      this.sources.push(id);
    }
    removeSource(id: string): void {
      this.sources = this.sources.filter((entry) => entry !== id);
    }
    setPaintProperty(): void {}
    setLayoutProperty(): void {}
    setFeatureState(): void {}
    removeFeatureState(): void {}
    getCanvas(): HTMLCanvasElement {
      return this.canvas;
    }
    getContainer(): HTMLElement {
      return this.canvas.parentElement!;
    }
    getStyle() {
      return { layers: [] };
    }
    getLayersOrder(): string[] {
      return this.layers;
    }
    /** A new style drops every layer and source, then loads. */
    setStyle(): void {
      this.layers = [];
      this.sources = [];
      queueMicrotask(() => this.fire('style.load'));
    }
    flyTo(): void {}
    easeTo(): void {}
    fitBounds(): void {}
    getCenter() {
      return { lng: 78, lat: 22 };
    }
    setCenter(): void {}
    getZoom(): number {
      return 4;
    }
    getBearing(): number {
      return 0;
    }
    getPitch(): number {
      return 0;
    }
    stop(): void {}
    remove(): void {
      this.canvas.remove();
    }
  }
  return { Map: FakeMap, maps };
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
  indexUrl: (model, field) => `/${model}/${field}/index.json`,
  gridUrl: (model, field, run, day) => `/${model}/${field}/${run}/${day}`,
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
const style = (n: number) => ({
  version: 8 as const,
  name: `style ${n}`,
  sources: {},
  layers: [],
});
const AREA = '0b0f8a52-6d0e-4c5b-9a43-2f6f2d7a1c11';

let measure: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  fake.maps.length = 0;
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
afterEach(() => measure.mockRestore());

describe('district clicks across style changes', () => {
  it('one click selects the district once after three style changes', async () => {
    const wrapper = mount(GlobeCanvas, {
      props: {
        layers: LAYERS,
        dataSource: SOURCE,
        style: style(0),
        status: 'ready' as const,
        frames: [FRAME],
        district: { country: 'in', url: 'https://tiles.test/{z}/{x}/{y}' },
      },
      attachTo: document.body,
    });
    await vi.waitFor(() => expect(fake.maps.length).toBe(1));
    const map = fake.maps[0]!;
    const fill = () => map.layers.find((id) => id.endsWith('-fill'));
    await vi.waitFor(() => expect(fill()).toBeDefined());

    for (let n = 1; n <= 3; n += 1) {
      await wrapper.setProps({ style: style(n) });
      await vi.waitFor(() => expect(fill()).toBeDefined());
    }
    // One click handler per district layer, not one per style.
    expect(map.layerHandlers.get(`click ${fill()}`)?.length).toBe(1);

    map.fireOn('click', fill()!, { features: [{ properties: { id: AREA } }] });
    expect(wrapper.emitted('select')).toEqual([[AREA]]);
    wrapper.unmount();
  });

  it('unmounting undoes the district bindings on the map', async () => {
    const wrapper = mount(GlobeCanvas, {
      props: {
        layers: LAYERS,
        dataSource: SOURCE,
        style: style(0),
        status: 'ready' as const,
        frames: [FRAME],
        district: { country: 'in', url: 'https://tiles.test/{z}/{x}/{y}' },
      },
      attachTo: document.body,
    });
    await vi.waitFor(() => expect(fake.maps.length).toBe(1));
    const map = fake.maps[0]!;
    await vi.waitFor(() =>
      expect(map.layers.some((id) => id.endsWith('-fill'))).toBe(true),
    );
    wrapper.unmount();
    const left = [...map.layerHandlers.values()].reduce(
      (sum, list) => sum + list.length,
      0,
    );
    expect(left).toBe(0);
  });
});
