import { mount } from '@vue/test-utils';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vite-plus/test';
import { defineComponent, h, ref, shallowRef } from 'vue';
import type { Grid } from '@geoql/maplibre-gl-weather';
import { useGlobeMap } from '../src/composables/use-globe-map';
import type { DistrictSource } from '../src/types';

/**
 * A link that names an area (`?area=<uuid>`) asks the globe to fly there
 * before the map, or its district source, can exist (23 Dec 2026: the card
 * opened and the globe stayed over the Arctic). The ask has to be kept and run
 * when the districts arrive, not dropped.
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
    fits: unknown[][] = [];
    // The tiles the district source has loaded, by area id.
    pieces = new Map<string, unknown[]>();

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
    fire(name: string): void {
      for (const handler of [...(this.handlers.get(name) ?? [])]) handler();
    }
    on(name: string, a: unknown, b?: unknown): this {
      // A layer-scoped handler (`on('click', layer, fn)`) is not under test.
      const handler = (typeof a === 'function' ? a : b) as Handler;
      if (typeof a === 'string') return this;
      this.handlers.set(name, [...(this.handlers.get(name) ?? []), handler]);
      return this;
    }
    off(name: string, a: unknown): this {
      this.handlers.set(
        name,
        (this.handlers.get(name) ?? []).filter((entry) => entry !== a),
      );
      return this;
    }
    once(name: string, handler: Handler): this {
      return this.on(name, handler);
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
    querySourceFeatures(_source: string, query: { filter: unknown[] }) {
      const id = (query.filter as unknown[][])[2] as unknown as string;
      return (this.pieces.get(id) ?? []).map((geometry) => ({ geometry }));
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
    getPadding() {
      return { top: 0, right: 0, bottom: 0, left: 0 };
    }
    flyTo(): void {}
    easeTo(): void {}
    fitBounds(...args: unknown[]): void {
      this.fits.push(args);
    }
    getCenter() {
      return { lng: 0, lat: 80 };
    }
    getZoom(): number {
      return 1;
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

const AREA = '0b0f8a52-6d0e-4c5b-9a43-2f6f2d7a1c11';
// Pune district as the tiles give it: [west, south, east, north] 73.3, 17.9, 75.2, 19.3.
const PUNE = {
  type: 'Polygon',
  coordinates: [
    [
      [73.3, 17.9],
      [75.2, 17.9],
      [75.2, 19.3],
      [73.3, 19.3],
      [73.3, 17.9],
    ],
  ],
};
const COVER = { top: 0, right: 0, bottom: 0, left: 0 };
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

const district = shallowRef<DistrictSource | null>(null);
function start() {
  let globe!: ReturnType<typeof useGlobeMap>;
  const Harness = defineComponent({
    setup() {
      const host = ref<HTMLElement | null>(null);
      globe = useGlobeMap({
        host,
        style: () => ({ version: 8 as const, sources: {}, layers: [] }),
        centroid: () => null,
        reducedMotion: true,
        frames: ref([FRAME]),
        mix: ref(0),
        palette: () => null,
        wind: ref(null),
        district,
        mountWhen: ref(true),
        onIdle: () => {},
      });
      return () => h('div', { ref: host });
    },
  });
  const wrapper = mount(Harness, { attachTo: document.body });
  return { wrapper, globe: () => globe };
}

let measure: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  fake.maps.length = 0;
  district.value = null;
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

describe('an area asked for before its district source is on the map', () => {
  it('flies there when the source arrives, and not before', async () => {
    const { wrapper, globe } = start();
    await globe().mount();
    await vi.waitFor(() => expect(fake.maps.length).toBe(1));
    const map = fake.maps[0]!;
    await vi.waitFor(() => expect(globe().status.value).toBe('ready'));
    map.pieces.set(AREA, [PUNE]);

    // The country list is still on its way: no district source on the map.
    globe().focusArea(AREA, COVER);
    expect(map.fits).toHaveLength(0);

    district.value = { country: 'in', url: 'https://tiles.test/{z}/{x}/{y}' };
    await vi.waitFor(() => expect(map.fits).toHaveLength(1));

    const [bounds, options] = map.fits[0] as [
      [[number, number], [number, number]],
      { maxZoom: number },
    ];
    expect(bounds).toEqual([
      [73.3, 17.9],
      [75.2, 19.3],
    ]);
    expect(options.maxZoom).toBe(6.5);
    wrapper.unmount();
  });

  it('forgets the ask when the area is released first', async () => {
    const { wrapper, globe } = start();
    await globe().mount();
    await vi.waitFor(() => expect(fake.maps.length).toBe(1));
    const map = fake.maps[0]!;
    await vi.waitFor(() => expect(globe().status.value).toBe('ready'));
    map.pieces.set(AREA, [PUNE]);

    globe().focusArea(AREA, COVER);
    globe().releaseArea();
    district.value = { country: 'in', url: 'https://tiles.test/{z}/{x}/{y}' };
    await vi.waitFor(() =>
      expect(map.layers.some((id) => id.endsWith('-fill'))).toBe(true),
    );
    expect(map.fits).toHaveLength(0);
    wrapper.unmount();
  });

  it('flies once, however often the layers are wired again', async () => {
    const { wrapper, globe } = start();
    await globe().mount();
    await vi.waitFor(() => expect(fake.maps.length).toBe(1));
    const map = fake.maps[0]!;
    await vi.waitFor(() => expect(globe().status.value).toBe('ready'));
    map.pieces.set(AREA, [PUNE]);

    globe().focusArea(AREA, COVER);
    district.value = { country: 'in', url: 'https://tiles.test/{z}/{x}/{y}' };
    await vi.waitFor(() => expect(map.fits).toHaveLength(1));
    // A new frame set wires the layers again.
    district.value = {
      country: 'in',
      url: 'https://tiles.test/v2/{z}/{x}/{y}',
    };
    await vi.waitFor(() => expect(map.layers.length).toBeGreaterThan(0));
    expect(map.fits).toHaveLength(1);
    wrapper.unmount();
  });
});
