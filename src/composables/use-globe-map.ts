import { shallowRef, watch } from 'vue';
import type { Ref } from 'vue';
import type { Map as MapLibreMap, StyleSpecification } from 'maplibre-gl';
import {
  WeatherFieldLayer,
  WindParticleLayer,
} from '@geoql/maplibre-gl-weather';
import type { Grid } from '@geoql/maplibre-gl-weather';
import type { DistrictSource, GlobeDataSource, WindPair } from '../types';
import {
  ROTATE_DEGREES_PER_SECOND,
  openingCamera,
  shouldRotate,
} from '../utils/camera';
import { fieldOpacity } from '../utils/handover';
import { paletteFor } from '../utils/palette';
import { maskDryRain } from '../utils/field-frames';
import { particleDensity } from '../utils/particles';
import { addDistrictLayers, bindDistrictClicks } from '../utils/districts';

export type { DistrictSource } from '../types';

/** Everything the map needs from the component. */
export interface UseGlobeMapInput {
  readonly host: Ref<HTMLElement | null>;
  readonly style: StyleSpecification;
  readonly centroid: readonly [number, number] | null;
  readonly reducedMotion: boolean;
  readonly source: GlobeDataSource;
  readonly frames: Ref<readonly Grid[]>;
  readonly mix: Ref<number>;
  readonly palette: readonly string[] | null;
  readonly wind: Ref<WindPair | null>;
  readonly district: Ref<DistrictSource | null>;
  /** True once the caller's data is ready; the map mounts then. */
  readonly mountWhen: Ref<boolean>;
  readonly onIdle: () => void;
  /** A district click, by the area's own UUID. */
  readonly onSelect?: (areaId: string) => void;
}

/** The map's own state, never the caller's data state. */
export type MapStatus = 'loading' | 'ready' | 'error';

/** The map handle and its lifecycle. */
export interface GlobeMap {
  readonly map: Ref<MapLibreMap | null>;
  /** `ready` only after the style loaded and the layers were added. */
  readonly status: Ref<MapStatus>;
  /** The reason, when `status` is `'error'`. */
  readonly error: Ref<string | null>;
  mount(): Promise<void>;
  dispose(): void;
}

const FIELD_ID = 'globe-field';
const FIELD_OPACITY = 0.85;
const PARTICLES_ID = 'globe-particles';
/** Rain under this many millimetres is dry: no-data, not a white wash. */
const DRY_RAIN_MM = 1;

/**
 * The map's lifecycle and its layers.
 *
 * MapLibre 6 refuses `setProjection` until a style is loaded, so the globe is
 * converted on `load` and again on `style.load` (a new style drops both the
 * projection and every custom layer). A mount can never run twice, and every
 * add is guarded by the layer's existence, so N mounts and any number of prop
 * changes leave exactly one map and one canvas.
 */
export function useGlobeMap(input: UseGlobeMapInput): GlobeMap {
  const map = shallowRef<MapLibreMap | null>(null);
  const status = shallowRef<MapStatus>('loading');
  const error = shallowRef<string | null>(null);
  let field: WeatherFieldLayer | null = null;
  let particles: WindParticleLayer | null = null;
  let frame = 0;
  let interacted = false;
  let mounting = false;
  let districtBound = false;
  let resize: ResizeObserver | null = null;

  const stopRotation = (): void => {
    if (frame !== 0) cancelAnimationFrame(frame);
    frame = 0;
  };

  const rotate = (): void => {
    const instance = map.value;
    if (!instance || !shouldRotate(input.reducedMotion, interacted)) return;
    const centre = instance.getCenter();
    const lng = centre.lng + ROTATE_DEGREES_PER_SECOND / 60;
    instance.setCenter([lng > 180 ? lng - 360 : lng, centre.lat]);
    frame = requestAnimationFrame(rotate);
  };

  /** The projection, once the style can take it. */
  const project = (instance: MapLibreMap): void => {
    if (!instance.isStyleLoaded()) return;
    instance.setProjection({ type: 'globe' });
  };

  const addField = (instance: MapLibreMap): void => {
    const frames = input.frames.value;
    if (frames.length === 0) return;
    if (field && instance.getLayer(FIELD_ID)) {
      field.setFrames(maskDryRain(frames, DRY_RAIN_MM), input.mix.value);
      return;
    }
    const first = frames[0];
    const palette = input.palette ?? paletteFor(first?.meta.field ?? 'rain');
    field = new WeatherFieldLayer({
      id: FIELD_ID,
      frames: maskDryRain(frames, DRY_RAIN_MM),
      mix: input.mix.value,
      palette,
      opacity: FIELD_OPACITY,
    });
    if (!instance.getLayer(FIELD_ID)) instance.addLayer(field);
  };

  const addParticles = (instance: MapLibreMap): void => {
    const wind = input.wind.value;
    if (!wind || particles) return;
    const width = input.host.value?.clientWidth ?? 0;
    const dpr = globalThis.devicePixelRatio ?? 1;
    particles = new WindParticleLayer({
      id: PARTICLES_ID,
      u: wind.u,
      v: wind.v,
      count: particleDensity(width, dpr, input.reducedMotion),
      animated: !input.reducedMotion,
    });
    if (!instance.getLayer(PARTICLES_ID)) instance.addLayer(particles);
  };

  const addDistricts = (instance: MapLibreMap): void => {
    const district = input.district.value;
    if (!district) return;
    const ids = addDistrictLayers(instance, district.country, district.url);
    if (districtBound || !input.onSelect) return;
    districtBound = true;
    bindDistrictClicks(instance, ids.fill, input.onSelect);
  };

  const wire = (): void => {
    const instance = map.value;
    if (!instance || !instance.isStyleLoaded()) return;
    addField(instance);
    addParticles(instance);
    addDistricts(instance);
  };

  /**
   * A pane can be laid out after the data arrives (a grid, a font, a tab that
   * opens): keep watching the host and mount the moment it has a size. A host
   * that never gets one never mounts, which is the honest outcome.
   */
  const watchSize = (): void => {
    if (resize !== null || typeof ResizeObserver === 'undefined') return;
    const host = input.host.value;
    if (!host) return;
    resize = new ResizeObserver(() => {
      if (map.value !== null) return;
      const rect = host.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      void mount();
    });
    resize.observe(host);
  };

  const mount = async (): Promise<void> => {
    if (map.value || mounting) return;
    const host = input.host.value;
    if (!host || typeof window === 'undefined') return;
    const rect = host.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      watchSize();
      return;
    }
    mounting = true;
    error.value = null;
    status.value = 'loading';
    try {
      const { Map } = await import('maplibre-gl');
      if (map.value) return;
      const camera = openingCamera(input.centroid);
      const created = new Map({
        container: host,
        style: input.style,
        center: camera.center,
        zoom: camera.zoom,
        // Below 0 a globe collapses to a point and MapLibre asks for a tile at
        // y = Infinity; the world view is zoom 0 and the floor.
        minZoom: 0,
        pitch: camera.pitch,
        attributionControl: false,
      });
      map.value = created;
      created.on('load', () => {
        project(created);
        wire();
        status.value = 'ready';
        input.onIdle();
      });
      created.on('style.load', () => {
        // A new style drops every custom layer and the click bindings that
        // name them; wire them again, once.
        districtBound = false;
        project(created);
        wire();
      });
      created.on('zoom', () => {
        if (!field) return;
        field.setOpacity(FIELD_OPACITY * fieldOpacity(created.getZoom()));
      });
      const stop = (): void => {
        interacted = true;
        stopRotation();
      };
      const canvas = created.getCanvas();
      canvas.addEventListener('pointerdown', stop, { once: true });
      canvas.addEventListener('wheel', stop, { once: true });
      canvas.addEventListener('touchstart', stop, { once: true });
      if (shouldRotate(input.reducedMotion, interacted)) {
        frame = requestAnimationFrame(rotate);
      }
    } catch (cause) {
      // A map that failed says so, with the cause; a host renders that instead
      // of a blank pane that claims to be ready.
      status.value = 'error';
      error.value = String(cause).slice(0, 200);
    } finally {
      mounting = false;
    }
  };

  // Mount when the caller says its data is ready, and again if the host ref
  // arrives later: a stage that mounts while its data is still loading must
  // still draw when the data lands. Nothing else calls mount().
  watch(
    input.mountWhen,
    (ready) => {
      if (ready) void mount();
    },
    { immediate: true },
  );
  watch(input.host, () => {
    if (input.mountWhen.value) void mount();
  });

  watch(input.frames, () => wire());
  watch(input.mix, (value) => field?.setMix(value));
  watch(input.wind, () => wire());
  watch(input.district, () => wire());

  const dispose = (): void => {
    status.value = 'loading';
    error.value = null;
    resize?.disconnect();
    resize = null;
    stopRotation();
    field = null;
    particles = null;
    districtBound = false;
    map.value?.remove();
    map.value = null;
  };

  return { map, status, error, mount, dispose };
}
